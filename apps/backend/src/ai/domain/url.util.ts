import { createHash } from 'crypto';

const TRACKING_PARAMS =
  /^(utm_.+|fbclid|gclid|igshid|mc_cid|mc_eid|ref|ref_src|_ga|amp)$/i;

// One spelling per page, so the same article is recognised whichever link led to it.
export const normalizeUrl = (raw: string, base?: string): string => {
  const url = new URL(raw.trim(), base);
  url.hash = '';
  url.username = '';
  url.password = '';
  const params = [...url.searchParams]
    .filter(
      ([key, value]) =>
        !TRACKING_PARAMS.test(key) &&
        !(key.toLowerCase() === 'outputtype' && value === 'amp'),
    )
    .sort(([a, x], [b, y]) => a.localeCompare(b) || x.localeCompare(y));
  url.search = new URLSearchParams(params).toString();
  url.pathname = (url.pathname.replace(/\/+$/, '') || '/').replace(
    /%[0-9a-f]{2}/gi,
    (code) => code.toUpperCase(),
  );
  return url.href;
};

export const urlHash = (url: string): string =>
  createHash('sha256').update(url).digest('hex');

// True for the listed hosts and their subdomains.
export const isAllowedHost = (
  url: string,
  allowed_hosts: string[],
): boolean => {
  const host = new URL(url).hostname;
  return allowed_hosts.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`),
  );
};
