import { setTimeout as sleep } from 'timers/promises';
import robotsParser from 'robots-parser';
import { Agent, fetch } from 'undici';
import { AiFetchError } from '../../domain/fetch-error';
import { assertPublicUrl, publicLookup } from './address-guard';

const TIMEOUT_MS = 15_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const RETRY_WAITS_MS = [2_000, 8_000];
const MAX_RETRY_AFTER_MS = 30_000;
const ROBOTS_TTL_MS = 24 * 60 * 60 * 1000;
const TEXT_TYPES = /(html|xml|rss|atom|text\/plain)/i;

export type TPage = {
  url: string;
  text: string;
  not_modified: boolean;
  etag?: string;
  last_modified?: string;
};

export type TPageOptions = {
  min_request_gap_ms: number;
  signal: AbortSignal;
  headers?: Record<string, string>;
  // Extra check on the address and on every redirect.
  assertUrl?: (url: string) => void;
};

type TRobots = ReturnType<typeof robotsParser>;

type TClientConfig = {
  user_agent: string;
  // Only tests replace the guard, to reach a server on this machine.
  guard?: { assertUrl: (url: string) => void; dispatcher: Agent };
  retry_waits_ms?: number[];
};

const publicGuard = () => ({
  assertUrl: assertPublicUrl,
  dispatcher: new Agent({
    connect: { lookup: publicLookup, timeout: TIMEOUT_MS },
  }),
});

const decode = (bytes: Buffer, content_type: string): string => {
  const declared =
    /charset=["']?([\w-]+)/i.exec(content_type)?.[1] ??
    /(?:charset|encoding)=["']?([\w-]+)/i.exec(
      bytes.subarray(0, 1024).toString('latin1'),
    )?.[1];
  try {
    return new TextDecoder(declared ?? 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
};

const reasonOf = (error: unknown): string => {
  const { message, cause } = error as Error & { cause?: Error };
  return cause?.message || message;
};

/**
 * The only way the worker reads the web: public addresses only, robots.txt respected on the
 * address and on every redirect, one request at a time per host with a pause in between.
 */
export const createPoliteClient = ({
  user_agent,
  guard = publicGuard(),
  retry_waits_ms = RETRY_WAITS_MS,
}: TClientConfig) => {
  const queues = new Map<string, Promise<unknown>>();
  const lastRequest = new Map<string, number>();
  const robots = new Map<string, { rules: TRobots; until: number }>();

  // Requests to one host wait for each other.
  const inTurn = async <T>(
    host: string,
    gap_ms: number,
    signal: AbortSignal,
    task: () => Promise<T>,
  ): Promise<T> => {
    const turn = (queues.get(host) ?? Promise.resolve()).then(async () => {
      const wait = (lastRequest.get(host) ?? 0) + gap_ms - Date.now();
      if (wait > 0) await sleep(wait, undefined, { signal });
      signal.throwIfAborted();
      try {
        return await task();
      } finally {
        lastRequest.set(host, Date.now());
      }
    });
    queues.set(
      host,
      turn.catch(() => undefined),
    );
    return await turn;
  };

  const readBody = async (
    body: AsyncIterable<Uint8Array> | null,
    url: string,
  ): Promise<Buffer> => {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of body ?? []) {
      size += chunk.length;
      if (size > MAX_BYTES) {
        throw new AiFetchError('unusable', `Larger than 5 MB: ${url}`);
      }
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  };

  type TReply = {
    status: number;
    headers: { get(name: string): string | null };
    body: Buffer;
  };

  // One request, no redirect followed.
  const request = (
    url: string,
    gap_ms: number,
    { signal, headers }: Pick<TPageOptions, 'signal' | 'headers'>,
  ): Promise<TReply> =>
    inTurn(new URL(url).host, gap_ms, signal, async () => {
      try {
        const response = await fetch(url, {
          dispatcher: guard.dispatcher,
          redirect: 'manual',
          signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
          headers: { 'user-agent': user_agent, ...headers },
        });
        const usable =
          response.ok &&
          TEXT_TYPES.test(response.headers.get('content-type') ?? 'text/plain');
        if (response.ok && !usable) {
          await response.body?.cancel();
          throw new AiFetchError('unusable', `Not a text page: ${url}`);
        }
        const body = usable
          ? await readBody(response.body, url)
          : Buffer.alloc(0);
        if (!usable) await response.body?.cancel();
        return { status: response.status, headers: response.headers, body };
      } catch (error) {
        // A stop or a deadline from outside is not the outlet's fault.
        signal.throwIfAborted();
        if (error instanceof AiFetchError) throw error;
        if ((error as Error).cause instanceof AiFetchError) {
          throw (error as Error).cause;
        }
        throw new AiFetchError('network', `${reasonOf(error)}: ${url}`);
      }
    });

  const redirectTarget = ({ status, headers }: TReply, url: string) => {
    const location = headers.get('location');
    return status >= 300 && status < 400 && status !== 304 && location
      ? new URL(location, url).href
      : undefined;
  };

  const rulesFor = async (
    url: string,
    gap_ms: number,
    signal: AbortSignal,
  ): Promise<TRobots> => {
    const { origin } = new URL(url);
    const known = robots.get(origin);
    if (known && known.until > Date.now()) return known.rules;

    const address = `${origin}/robots.txt`;
    let current = address;
    let reply = await request(current, gap_ms, { signal });
    for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
      const target = redirectTarget(reply, current);
      if (!target) break;
      guard.assertUrl(target);
      current = target;
      reply = await request(current, gap_ms, { signal });
    }
    // RFC 9309: no file (4xx) allows everything; an outlet that cannot answer allows nothing.
    if (reply.status >= 500 || reply.status === 429) {
      throw new AiFetchError('busy', `HTTP ${reply.status}: ${address}`);
    }
    const rules = robotsParser(
      address,
      reply.status < 300 ? reply.body.toString('utf8') : '',
    );
    robots.set(origin, { rules, until: Date.now() + ROBOTS_TTL_MS });
    return rules;
  };

  const once = async (
    first: string,
    options: TPageOptions,
  ): Promise<TReply & { url: string }> => {
    const { min_request_gap_ms, signal, assertUrl } = options;
    let url = first;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      guard.assertUrl(url);
      assertUrl?.(url);
      const rules = await rulesFor(url, min_request_gap_ms, signal);
      if (rules.isAllowed(url, user_agent) === false) {
        throw new AiFetchError('robots', `robots.txt does not allow ${url}`);
      }
      const crawl_delay_ms = (rules.getCrawlDelay(user_agent) ?? 0) * 1000;
      const reply = await request(
        url,
        Math.max(min_request_gap_ms, crawl_delay_ms),
        options,
      );
      const target = redirectTarget(reply, url);
      if (!target) return { ...reply, url };
      url = target;
    }
    throw new AiFetchError('unusable', `Too many redirects: ${first}`);
  };

  const retryAfter = (header: string | null): number | undefined => {
    if (!header) return undefined;
    const seconds = Number(header);
    return Number.isNaN(seconds)
      ? Date.parse(header) - Date.now()
      : seconds * 1000;
  };

  const getPage = async (
    url: string,
    options: TPageOptions,
  ): Promise<TPage> => {
    for (let attempt = 0; ; attempt++) {
      let failure: AiFetchError;
      let wait: number | undefined = retry_waits_ms[attempt];
      try {
        const { status, headers, body, url: final } = await once(url, options);
        if (status === 304 || (status >= 200 && status < 300)) {
          return {
            url: final,
            text: decode(body, headers.get('content-type') ?? ''),
            not_modified: status === 304,
            etag: headers.get('etag') ?? undefined,
            last_modified: headers.get('last-modified') ?? undefined,
          };
        }
        const message = `HTTP ${status}: ${final}`;
        if ([401, 403, 451].includes(status)) {
          throw new AiFetchError('denied', message);
        }
        if (status < 500 && status !== 429) {
          throw new AiFetchError('gone', message);
        }
        failure = new AiFetchError('busy', message);
        const asked = retryAfter(headers.get('retry-after'));
        if (wait !== undefined && asked !== undefined && asked > wait) {
          wait = asked <= MAX_RETRY_AFTER_MS ? asked : undefined;
        }
      } catch (error) {
        if (!(error instanceof AiFetchError) || error.kind !== 'network') {
          throw error;
        }
        failure = error;
      }
      if (wait === undefined) throw failure;
      await sleep(wait, undefined, { signal: options.signal });
    }
  };

  return { getPage, close: () => guard.dispatcher.close() };
};

export type TPoliteClient = ReturnType<typeof createPoliteClient>;
