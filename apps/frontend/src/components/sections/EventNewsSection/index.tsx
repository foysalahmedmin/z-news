import NewsCard from "@/components/cards/NewsCard";
import {
  NewsFeaturedLayout,
  NewsMinimalLayout,
} from "@/components/sections/NewsLayouts";
import Icon from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { TEvent } from "@/types/event.type";
import { TNews } from "@/types/news.type";
import Link from "next/link";

// Lead story in the middle with two stories on each side; the lead comes
// first in the markup so it is also first on phones.
const DESKTOP_CELLS = [
  "lg:col-span-6 lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:text-3xl",
  "lg:col-span-3 lg:col-start-1 lg:row-start-1",
  "lg:col-span-3 lg:col-start-1 lg:row-start-2",
  "lg:col-span-3 lg:col-start-10 lg:row-start-1",
  "lg:col-span-3 lg:col-start-10 lg:row-start-2",
];

const EventNewsSection: React.FC<{
  event: Partial<TEvent>;
  data: TNews[];
}> = ({ event, data }) => {
  const { slug, name, icon, layout } = event;

  if (!data.length) return null;

  return (
    <section
      className={cn(
        "bg-amber-500/5 py-6 md:py-16",
        layout === "standard" && "bg-muted",
      )}
    >
      <div className="container">
        <Link
          href={`/event/${slug}`}
          className="group mb-6 flex flex-col items-center text-center md:mb-10"
        >
          {icon && (
            <span className="bg-background mb-3 inline-flex rounded-full p-3 shadow">
              <Icon className="size-6 md:size-8" name={icon} />
            </span>
          )}
          <h2 className="text-2xl font-bold md:text-4xl">{name}</h2>
          <span className="bg-primary mt-3 h-1 w-20 rounded-full transition-[width] duration-300 group-hover:w-32 md:mt-4" />
        </Link>

        {layout === "featured" ? (
          <NewsFeaturedLayout data={data} />
        ) : layout === "minimal" ? (
          <NewsMinimalLayout data={data} />
        ) : (
          <div className="news-rows md:grid-cols-2 md:gap-6 lg:grid-cols-12 lg:grid-rows-2">
            {data.map((item, index) => (
              <NewsCard
                key={item._id}
                className={cn(
                  "md:border-foreground/25 md:rounded md:border md:border-dashed md:p-4",
                  index === 0 && "md:col-span-2",
                  DESKTOP_CELLS[index],
                )}
                type="grid"
                lead={index === 0}
                news={item}
                sizes={
                  index === 0
                    ? "(min-width: 1024px) 50vw, 100vw"
                    : "(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 34vw"
                }
              />
            ))}
          </div>
        )}

        {slug && (
          <div className="mt-4 text-center md:mt-10">
            <Link
              href={`/event/${slug}`}
              className="inline-flex items-center gap-2 py-2.5 font-medium hover:text-blue-900 dark:hover:text-blue-300"
            >
              এই ইভেন্টের সব খবর দেখুন
              <Icon name="arrow-right" className="size-5" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default EventNewsSection;
