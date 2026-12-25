import NewsCard from "@/components/cards/NewsCard";
import {
  NewsFeaturedLayout,
  NewsMinimalLayout,
  PHONE_ITEMS,
} from "@/components/sections/NewsLayouts";
import Icon from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { fetchSectionNews } from "@/services/news.service";
import { TCategory } from "@/types/category.type";
import { TNews } from "@/types/news.type";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

const CategoryNewsSection: React.FC<{
  category: Partial<TCategory>;
  /** Stories to show; by default the latest ones of the category. */
  news?: TNews[];
  /** Ids of stories already on the page. */
  shown?: string[];
}> = async ({ category, news, shown }) => {
  const { _id, slug, name, icon, layout } = category;

  const data =
    news ??
    (await fetchSectionNews(
      { category: _id },
      layout === "minimal" ? 6 : layout === "featured" ? 7 : 10,
      shown,
    ));

  if (!data.length) return null;

  // Without a category this is the latest news, which search lists in full.
  const href = slug ? `/category/${slug}` : "/search";

  return (
    <section
      className={cn({ "bg-muted py-6 md:py-16": layout === "standard" })}
    >
      <div className="container space-y-4 md:space-y-10">
        <div className="flex items-center gap-4">
          <Link href={href} className="group relative">
            <div className="relative z-10 flex items-center gap-3 md:gap-4">
              {icon && <Icon className="ml-3 size-7 md:size-10" name={icon} />}
              <h2 className="text-xl font-bold group-hover:text-blue-900 md:text-3xl dark:group-hover:text-blue-300">
                {name}
              </h2>
            </div>
            <div className="absolute inset-0 my-auto flex w-fit items-center gap-2 opacity-10">
              {icon && <Icon className="size-12 md:size-16" name={icon} />}
            </div>
          </Link>
          <div className="border-muted-foreground flex-1 border-y py-1" />
          <Link
            href={href}
            aria-label={`${name}: আরও খবর`}
            className="-my-2 flex items-center py-3 text-sm font-semibold hover:text-blue-900 dark:hover:text-blue-300"
          >
            আরও
            <ChevronRight size={16} />
          </Link>
        </div>

        {layout === "featured" ? (
          <NewsFeaturedLayout data={data} />
        ) : layout === "minimal" ? (
          <NewsMinimalLayout data={data} />
        ) : (
          <div
            className={cn(
              "news-rows md:grid-cols-2 lg:grid-cols-3",
              // Fixed rows sized for 10 items; fewer would leave empty rows.
              data.length >= 10 &&
                "md:grid-flow-col md:grid-rows-6 lg:grid-rows-4",
            )}
          >
            {data.map((item, index) => (
              <NewsCard
                className={cn({
                  "md:row-span-3 md:text-xl": index === 0,
                  "max-md:hidden": index >= PHONE_ITEMS,
                })}
                classNameDescription={cn({
                  "md:line-clamp-2 lg:line-clamp-1 xl:line-clamp-2 2xl:line-clamp-3":
                    index !== 0,
                })}
                type={index === 0 ? "grid" : "list"}
                lead={index === 0}
                news={item}
                key={item._id}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CategoryNewsSection;
