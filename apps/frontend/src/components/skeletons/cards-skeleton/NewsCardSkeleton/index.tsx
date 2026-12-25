import { cn } from "@/lib/utils";
import React from "react";

type TNewsCardSkeletonProps = {
  type: "grid" | "list";
  lead?: boolean;
  className?: string;
};

// Same shape as NewsCard, so nothing jumps when the news arrives.
const NewsCardSkeleton: React.FC<TNewsCardSkeletonProps> = ({
  type,
  lead = false,
  className,
}) => {
  const isGrid = type === "grid";

  return (
    <div
      className={cn(
        "flex animate-pulse gap-3 md:gap-4",
        isGrid && "md:flex-col md:gap-0",
        lead && "max-md:flex-col",
        className,
      )}
    >
      <div
        className={cn(
          "bg-muted aspect-4/3 w-1/3 shrink-0 self-start md:aspect-video",
          isGrid ? "md:w-full" : "md:w-1/2",
          lead && "max-md:aspect-video max-md:w-full",
        )}
      />
      <div className={cn("min-w-0 flex-1 space-y-2", isGrid && "md:py-4")}>
        <div className="bg-muted h-[1.25em] w-full rounded" />
        <div className="bg-muted h-[1.25em] w-3/4 rounded" />
        <div className="bg-muted h-3 w-1/2 rounded" />
      </div>
    </div>
  );
};

export default NewsCardSkeleton;
