import NewsCard from "@/components/cards/NewsCard";
import { cn } from "@/lib/utils";
import { TNews } from "@/types/news.type";
import React from "react";

/** Stories the grid holds: one lead and six beside it. */
export const LEAD_GRID_ITEMS = 7;

// Top of a category or event page.
const NewsLeadGridSection: React.FC<{ data?: TNews[] }> = ({ data }) => {
  if (!data?.length) return null;

  return (
    <section>
      <div className="container">
        <h2 className="sr-only">প্রধান সংবাদ</h2>
        <div
          className={cn(
            "news-rows md:grid-cols-2 lg:grid-cols-3",
            // Fixed rows sized for 7 items; fewer would leave empty rows.
            data.length >= LEAD_GRID_ITEMS &&
              "md:grid-flow-col md:grid-rows-5 lg:grid-rows-3",
          )}
        >
          {data.map((item, index) => (
            <NewsCard
              className={cn({ "md:row-span-3 md:text-xl": index === 0 })}
              type={index === 0 ? "grid" : "list"}
              lead={index === 0}
              news={item}
              key={item._id}
              preload={index === 0} // category and event page LCP image
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default NewsLeadGridSection;
