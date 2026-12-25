import { Readability } from '@mozilla/readability';
import { JSDOM, VirtualConsole } from 'jsdom';
import { TAiExtractedArticle, TAiSourceConfig } from '../../domain/ai.type';
import { AiFetchError } from '../../domain/fetch-error';
import {
  cleanText,
  countWords,
  detectLanguage,
  ledeOf,
} from '../../domain/text.util';
import { isAllowedHost, normalizeUrl } from '../../domain/url.util';
import { toDate } from './listing-parser';

const MIN_FULL_WORDS = 150;
const MAX_BODY_CHARS = 20_000;
const BLOCKS = 'p, h2, h3, h4, li, blockquote, pre, td';

type TJsonLd = Record<string, unknown>;

// Scripts never run and nothing is loaded: jsdom only builds the tree.
export const withDocument = <T>(
  html: string,
  url: string,
  read: (document: Document) => T,
): T => {
  const dom = new JSDOM(html, { url, virtualConsole: new VirtualConsole() });
  try {
    return read(dom.window.document);
  } finally {
    dom.window.close();
  }
};

const jsonLd = (document: Document): TJsonLd[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(
    (script) => {
      try {
        const data = JSON.parse(script.textContent ?? '');
        return [data].flat().flatMap((node) => node?.['@graph'] ?? node ?? []);
      } catch {
        return [];
      }
    },
  );

const isType = (node: TJsonLd, pattern: RegExp) =>
  [node['@type']].flat().some((type) => pattern.test(String(type)));

const paragraphsOf = (root: Element): string[] => {
  const blocks = [...root.querySelectorAll(BLOCKS)]
    // The innermost block only, or a quote's paragraph would count twice.
    .filter((block) => !block.querySelector(BLOCKS))
    .map((block) => cleanText(block.textContent ?? ''))
    .filter(Boolean);
  const whole = cleanText(root.textContent ?? '');
  // Some outlets write text straight into a div with line breaks.
  return blocks.join(' ').length > whole.length / 2
    ? blocks
    : [whole].filter(Boolean);
};

export const extractArticle = (
  html: string,
  url: string,
  source: TAiSourceConfig,
): TAiExtractedArticle =>
  withDocument(html, url, (document) => {
    const { selectors = {} } = source;
    const meta = (name: string) =>
      document
        .querySelector(`meta[property="${name}"], meta[name="${name}"]`)
        ?.getAttribute('content')
        ?.trim() || undefined;
    const pick = (selector?: string) =>
      (selector && document.querySelector(selector)) || undefined;

    const data = jsonLd(document);
    const story =
      data.find((node) => isType(node, /(Article|BlogPosting|Report)$/)) ?? {};
    const live =
      data.some((node) => isType(node, /^LiveBlogPosting$/)) ||
      source.live_url_patterns.some((pattern) => url.includes(pattern));

    const canonicalOf = () => {
      const link =
        document
          .querySelector('link[rel="canonical"]')
          ?.getAttribute('href')
          ?.trim() || meta('og:url');
      const own = normalizeUrl(url);
      if (!link || !URL.canParse(link, url)) return own;
      const canonical = normalizeUrl(link, url);
      // Some sites name their front page, or a partner's page, as canonical.
      return isAllowedHost(canonical, source.allowed_hosts) &&
        new URL(canonical).pathname !== '/'
        ? canonical
        : own;
    };

    const canonical_url = canonicalOf();
    const image = meta('og:image');
    const time = pick(selectors.published_at);
    const published_at = toDate(
      time?.getAttribute('datetime') ??
        time?.textContent?.trim() ??
        meta('article:published_time') ??
        (story.datePublished as string | undefined),
    );
    const heading =
      pick(selectors.title)?.textContent ??
      meta('og:title') ??
      (story.headline as string | undefined) ??
      document.querySelector('h1')?.textContent ??
      document.title;

    selectors.exclude?.forEach((selector) =>
      document.querySelectorAll(selector).forEach((node) => node.remove()),
    );

    let extraction_method: TAiExtractedArticle['extraction_method'] =
      'selectors';
    const chosen = pick(selectors.content);
    let paragraphs = chosen ? paragraphsOf(chosen) : [];
    let byline = meta('author');
    if (!paragraphs.length) {
      extraction_method = 'readability';
      // Readability changes the document, so it comes last.
      const readable = new Readability(document).parse();
      byline = readable?.byline?.trim() || byline;
      const holder = document.createElement('div');
      holder.innerHTML = readable?.content ?? '';
      paragraphs = paragraphsOf(holder);
    }

    const title = cleanText(heading ?? '');
    if (!title || !paragraphs.length) {
      throw new AiFetchError('unusable', `No article text found: ${url}`);
    }

    const text = paragraphs.join('\n\n');
    const word_count = countWords(text);
    const paywalled = data.some(
      ({ isAccessibleForFree: free }) =>
        free !== undefined && String(free).toLowerCase() === 'false',
    );
    return {
      url,
      canonical_url,
      title,
      lede: ledeOf(paragraphs),
      body_text: text.slice(0, MAX_BODY_CHARS),
      word_count,
      language: detectLanguage(text),
      byline: byline && cleanText(byline).slice(0, 200),
      image_url:
        image && URL.canParse(image, url)
          ? new URL(image, url).href
          : undefined,
      published_at,
      content_kind: live ? 'live' : 'article',
      content_status:
        paywalled || word_count < MIN_FULL_WORDS ? 'partial' : 'full',
      extraction_method,
    };
  });
