import { cn } from "@/lib/utils";
import NewsCardSkeleton from "../../cards-skeleton/NewsCardSkeleton";

// Loading state of a category or event page.
const NewsArchiveSkeleton: React.FC = () => {
  return (
    <div>
      <div className="bg-muted py-4 shadow md:py-6">
        <div className="container">
          <div className="bg-muted-foreground/20 h-8 w-40 animate-pulse rounded md:h-10" />
        </div>
      </div>
      <div className="container space-y-6 py-4 md:space-y-16 md:py-10">
        <div className="news-rows md:grid-flow-col md:grid-cols-2 md:grid-rows-5 lg:grid-cols-3 lg:grid-rows-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <NewsCardSkeleton
              key={index}
              type={index === 0 ? "grid" : "list"}
              lead={index === 0}
              className={cn({ "md:row-span-3 md:text-xl": index === 0 })}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default NewsArchiveSkeleton;
