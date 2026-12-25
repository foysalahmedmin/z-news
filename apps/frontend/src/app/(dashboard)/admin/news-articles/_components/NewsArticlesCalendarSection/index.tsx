"use client";

import Loader from "@/components/partials/admin/Loader";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { fetchBulkNews } from "@/services/admin-news.service";
import type { TNews } from "@/types/admin-news.type";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

// "2026-12-25", in the viewer's own time zone.
const toDay = (date: Date | string) =>
  new Date(date).toLocaleDateString("en-CA");

const Item = ({ news }: { news: TNews }) => (
  <Link
    href={`/admin/news-articles/${news._id}`}
    title={news.title}
    className="hover:bg-muted flex items-center gap-2 rounded px-1 text-sm max-md:min-h-11 md:gap-1.5 md:py-0.5 md:text-xs"
  >
    <span
      className={cn(
        "bg-accent size-1.5 shrink-0 rounded-full",
        news.status === "published" ? "success" : "warning",
      )}
    />
    <span className="max-md:line-clamp-2 md:truncate">{news.title}</span>
  </Link>
);

const NewsArticlesCalendarSection = () => {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const move = (by: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  const length = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const days = Array.from(
    { length },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1),
  );
  const from = toDay(days[0]);
  const to = toDay(days[length - 1]);

  const { data, isLoading } = useQuery({
    queryKey: ["news_articles", "calendar", from],
    // shortcut: 100 articles a month (the API's page limit), load by week when
    // a month holds more.
    queryFn: () =>
      fetchBulkNews({
        published_at_gte: from,
        published_at_lte: to,
        sort: "published_at",
        limit: 100,
      }),
  });

  const byDay = days.map((date) => ({
    date,
    day: toDay(date),
    items: (data?.data || []).filter(
      ({ published_at }) => published_at && toDay(published_at) === toDay(date),
    ),
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            shape="icon"
            size="none"
            className="border-border size-11 md:size-9"
            onClick={() => move(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            shape="icon"
            size="none"
            className="border-border size-11 md:size-9"
            onClick={() => move(1)}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Loader />
      ) : (
        <>
          {/* Phones: the days that have articles, one under the other. */}
          <div className="space-y-4 md:hidden">
            {byDay.every(({ items }) => !items.length) && (
              <p className="text-muted-foreground py-6 text-center text-sm">
                No articles this month.
              </p>
            )}
            {byDay
              .filter(({ items }) => items.length)
              .map(({ date, day, items }) => (
                <section key={day}>
                  <h3 className="text-muted-foreground border-b pb-1 text-sm">
                    {date.toLocaleDateString("en-US", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </h3>
                  {items.map((news) => (
                    <Item key={news._id} news={news} />
                  ))}
                </section>
              ))}
          </div>

          <div className="grid grid-cols-7 border-s border-t max-md:hidden">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="text-muted-foreground border-e border-b p-2 text-center text-xs font-medium"
              >
                {day}
              </div>
            ))}
            {byDay.map(({ date, day, items }, i) => (
              <div
                key={day}
                style={i ? undefined : { gridColumnStart: date.getDay() + 1 }}
                className="min-h-28 min-w-0 border-e border-b p-1"
              >
                <span className="text-muted-foreground px-1 text-xs">
                  {date.getDate()}
                </span>
                <div className="max-h-28 overflow-y-auto">
                  {items.map((news) => (
                    <Item key={news._id} news={news} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default NewsArticlesCalendarSection;
