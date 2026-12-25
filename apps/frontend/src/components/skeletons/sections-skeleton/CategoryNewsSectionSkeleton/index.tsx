import { cn } from "@/lib/utils";
import NewsCardSkeleton from "../../cards-skeleton/NewsCardSkeleton";

const CategoryNewsSectionSkeleton: React.FC = () => {
  return (
    <section className="container space-y-4 md:space-y-10">
      <div className="flex items-center gap-4">
        <div className="bg-muted h-7 w-32 animate-pulse rounded md:h-10 md:w-48" />
        <div className="flex-1 border-y py-1" />
      </div>
      <div className="news-rows md:grid-flow-col md:grid-cols-2 md:grid-rows-6 lg:grid-cols-3 lg:grid-rows-4">
        {Array.from({ length: 10 }).map((_, index) => (
          <NewsCardSkeleton
            key={index}
            type={index === 0 ? "grid" : "list"}
            lead={index === 0}
            className={cn({
              "md:row-span-3 md:text-xl": index === 0,
              "max-md:hidden": index >= 5,
            })}
          />
        ))}
      </div>
    </section>
  );
};

export default CategoryNewsSectionSkeleton;
