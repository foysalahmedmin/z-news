import { ENV } from "@/config";
import { getInternalHeaders } from "@/lib/api";
import { TBulkNewsHeadlineResponse } from "@/types/news-headline.type";

// 5 min + on-demand expiry (app/api/revalidate). Items embed their news.
const HEADLINE_CACHE = { revalidate: 300, tags: ["headlines", "news"] };

export const fetchBulkNewsHeadlines = async (
  query?: Record<string, any>,
): Promise<TBulkNewsHeadlineResponse> => {
  const queryString = query
    ? `?${new URLSearchParams(query as Record<string, string>).toString()}`
    : "";

  const url = `${ENV.api_url}/api/news-headline/public${queryString}`;

  const response = await fetch(url, {
    method: "GET",
    headers: getInternalHeaders(),
    next: HEADLINE_CACHE,
  });

  if (!response.ok) {
    return {
      data: [],
      message: "Failed to fetch news headlines",
      success: false,
    };
  }

  return response.json() as Promise<TBulkNewsHeadlineResponse>;
};
