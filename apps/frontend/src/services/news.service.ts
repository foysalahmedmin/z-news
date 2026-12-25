import { ENV } from "@/config";
import { getInternalHeaders } from "@/lib/api";
import { TBulkNewsResponse, TNews, TNewsResponse } from "@/types/news.type";

// Public data is cached for 5 min and also expired on demand by the backend
// through POST /api/revalidate (see app/api/revalidate/route.ts) using these
// tags. News embeds its category/event, so those tags expire it too.
const NEWS_CACHE = {
  revalidate: 300,
  tags: ["news", "categories", "events"],
};

// 404 -> { data: null } so the page can call notFound(). Any other failure
// throws, so ISR keeps serving the last good page instead of caching an error.
export const fetchNews = async (
  slug: string,
  query?: Record<string, any>,
): Promise<TNewsResponse> => {
  const queryString = query
    ? `?${new URLSearchParams(query as Record<string, string>).toString()}`
    : "";

  const url = `${ENV.api_url}/api/news/${encodeURIComponent(slug)}/public${queryString}`;

  const response = await fetch(url, {
    method: "GET",
    headers: getInternalHeaders(),
    next: NEWS_CACHE,
  });

  if (response.status === 404) {
    return { data: null, message: "News not found", success: false } as any;
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch news "${slug}": ${response.status}`);
  }

  return response.json() as Promise<TNewsResponse>;
};

export const fetchBulkNews = async (
  query?: Record<string, any>,
): Promise<TBulkNewsResponse> => {
  try {
    const queryString = query
      ? `?${new URLSearchParams(query as Record<string, string>).toString()}`
      : "";

    const url = `${ENV.api_url}/api/news/public${queryString}`;

    const response = await fetch(url, {
      method: "GET",
      headers: getInternalHeaders(),
      next: NEWS_CACHE,
    });

    if (!response.ok) {
      return {
        data: [],
        message: "Failed to fetch all news",
        success: false,
      } as any;
    }

    return response.json() as Promise<TBulkNewsResponse>;
  } catch (error) {
    return {
      data: [],
      message: "Failed to fetch all news",
      success: false,
    } as any;
  }
};

/**
 * The latest stories for one section of a page. Those in `shown` (already on
 * the page) go last, so they only fill a section that has too few others.
 */
export const fetchSectionNews = async (
  query: Record<string, any>,
  limit: number,
  shown: string[] = [],
): Promise<TNews[]> => {
  const { data } = await fetchBulkNews({
    ...query,
    page: 1,
    limit: limit + shown.length,
    sort: "-published_at",
  });
  const isShown = ({ _id }: TNews) => Number(shown.includes(_id!));
  return [...(data || [])]
    .sort((a, b) => isShown(a) - isShown(b))
    .slice(0, limit);
};
