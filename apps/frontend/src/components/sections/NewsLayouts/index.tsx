import NewsCard from "@/components/cards/NewsCard";
import { cn } from "@/lib/utils";
import { TNews } from "@/types/news.type";

/** Phones show this many stories per section; the rest are behind "আরও". */
export const PHONE_ITEMS = 5;

type NewsLayoutProps = { data: TNews[] };

/** "featured": one wide lead story over a three-column grid. */
export const NewsFeaturedLayout = ({ data }: NewsLayoutProps) => (
  <div className="news-rows md:grid-cols-2 md:gap-6 lg:grid-cols-3">
    {data.map((item, index) =>
      index === 0 ? (
        <NewsCard
          key={item._id}
          type="list"
          lead
          news={item}
          className="md:col-span-full md:gap-6 md:text-2xl lg:text-3xl"
          classNameDescription="md:line-clamp-5 md:text-[0.6em]"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      ) : (
        <NewsCard
          key={item._id}
          type="grid"
          news={item}
          className={cn({ "max-md:hidden": index >= PHONE_ITEMS })}
        />
      ),
    )}
  </div>
);

/** "minimal": headlines with a small picture, no descriptions. */
export const NewsMinimalLayout = ({ data }: NewsLayoutProps) => (
  <div className="news-rows md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
    {data.map((item, index) => (
      <NewsCard
        key={item._id}
        type="list"
        news={item}
        className={cn({ "max-md:hidden": index >= PHONE_ITEMS })}
        classNameThumbnail="md:w-1/3"
        classNameDescription="hidden"
      />
    ))}
  </div>
);
