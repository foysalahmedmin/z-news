"use client";

import NewsCard from "@/components/cards/NewsCard";
import NewsCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCardSkeleton";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { fetchBulkNews } from "@/services/news.service";
import { TBulkNewsResponse, TNews } from "@/types/news.type";
import React, { useEffect, useEffectEvent, useState } from "react";
import { toast } from "react-toastify";

type NewsMoreSectionProps = {
  title?: string;
  /** "list" keeps one row per story on every screen size. */
  type?: "grid" | "list";
  /** Which archive to page through, e.g. `{ category: id }`. */
  query: Record<string, string | undefined>;
  /** Server-rendered first page; this component only fetches page 2+. */
  initial?: TBulkNewsResponse;
  /** Stories already shown higher up the page. */
  excludeIds?: string[];
  /** From xl up a sidebar lists the first page; start with the next one there. */
  firstPageInSidebar?: boolean;
};

const NewsMoreSection: React.FC<NewsMoreSectionProps> = ({
  title,
  type = "grid",
  query,
  initial,
  excludeIds = [],
  firstPageInSidebar = false,
}) => {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TNews[]>(initial?.data || []);
  const [total, setTotal] = useState(Number(initial?.meta?.total) || 0);
  const [isLoading, setIsLoading] = useState(false);

  const limit = Number(initial?.meta?.limit) || 12;
  const items = data.filter((item) => !excludeIds.includes(item._id));
  const hasMore = total > page * limit;

  const loadMore = async () => {
    setIsLoading(true);
    try {
      const {
        data: next = [],
        meta,
        success,
      } = await fetchBulkNews({
        sort: "-published_at",
        ...query,
        page: page + 1,
        limit,
      });
      if (!success) throw new Error("Failed to load more news");
      // A story published meanwhile shifts the pages; don't list it twice.
      setData((prev) => {
        const seen = new Set(prev.map((item) => item._id));
        return [...prev, ...next.filter((item) => !seen.has(item._id))];
      });
      setTotal(Number(meta?.total) || 0);
      setPage(page + 1);
    } catch {
      toast.error("আরও সংবাদ আনা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  };

  const startOnSecondPage = useEffectEvent(() => {
    if (
      firstPageInSidebar &&
      hasMore &&
      window.matchMedia("(min-width: 1280px)").matches
    ) {
      loadMore();
    }
  });
  useEffect(() => {
    startOnSecondPage();
  }, []);

  if (!items.length && !hasMore) return null;

  return (
    <section
      className={cn("print:hidden", {
        "xl:hidden": firstPageInSidebar && items.length <= limit && !hasMore,
      })}
    >
      <div className="container">
        {title ? (
          <div className="mb-4 flex items-center gap-4 md:mb-8">
            <h2 className="text-xl font-bold md:text-3xl">{title}</h2>
            <div className="border-muted-foreground flex-1 border-y py-1" />
          </div>
        ) : (
          <h2 className="sr-only">সংবাদ</h2>
        )}
        <div
          className={
            type === "grid"
              ? "news-rows md:grid-cols-2 lg:grid-cols-4"
              : "news-list"
          }
        >
          {items.map((item, index) => (
            <NewsCard
              key={item._id}
              type={type}
              news={item}
              className={cn({
                "xl:hidden": firstPageInSidebar && index < limit,
                "lg:text-lg": type === "list",
              })}
              classNameThumbnail={type === "list" ? "md:w-48" : undefined}
              sizes={
                type === "grid"
                  ? "(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 34vw"
                  : "(min-width: 768px) 192px, 34vw"
              }
            />
          ))}
          {isLoading &&
            Array.from({ length: 4 }).map((_, index) => (
              <NewsCardSkeleton key={index} type={type} />
            ))}
        </div>
        {hasMore && (
          <div className="mt-6 flex justify-center md:mt-10">
            <Button
              className="primary max-md:w-full"
              onClick={loadMore}
              isLoading={isLoading}
              size="lg"
            >
              {isLoading ? "লোড হচ্ছে..." : "আরও দেখুন"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default NewsMoreSection;
