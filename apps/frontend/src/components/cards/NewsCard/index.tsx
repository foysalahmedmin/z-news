import { cn } from "@/lib/utils";
import { TNews } from "@/types/news.type";
import { formatDate } from "@/utils/formatDate";
import { getNewsImage } from "@/utils/getNewsImage";
import { getDescription } from "@/utils/parseContentToDescription";
import { CheckCircle, Dot, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";

export type TNewsCardProps = {
  /** From md up: "grid" puts the picture above the text, "list" beside it. */
  type: "grid" | "list";
  /**
   * On phones a card is a compact row (small picture beside the headline).
   * A lead card keeps the full-width picture on top.
   */
  lead?: boolean;
  news?: Partial<TNews>;
  className?: string;
  classNameContent?: string;
  classNameThumbnail?: string;
  classNameTitle?: string;
  classNameDescription?: string;
  /** next/image `sizes`; defaults fit the usual three-column grid. */
  sizes?: string;
  /** Preload the picture (only for the page's LCP image). */
  preload?: boolean;
};

const NewsCard: React.FC<TNewsCardProps> = ({
  type,
  lead = false,
  news,
  className,
  classNameContent,
  classNameThumbnail,
  classNameTitle,
  classNameDescription,
  sizes = `${type === "grid" ? "(min-width: 1024px) 33vw, (min-width: 768px) 50vw" : "(min-width: 1024px) 17vw, (min-width: 768px) 25vw"}, ${lead ? "100vw" : "34vw"}`,
  preload,
}) => {
  const isGrid = type === "grid";
  const image = getNewsImage(news);
  const date = formatDate(news?.published_at, "date");
  const description = news?.description || getDescription(news?.content || "");

  return (
    <Link
      href={`/news/${news?.slug}`}
      className={cn(
        "group relative flex gap-3 md:gap-4",
        isGrid && "md:flex-col md:gap-0",
        lead && "max-md:flex-col",
        className,
      )}
      title={news?.title}
    >
      <div
        className={cn(
          "bg-muted relative aspect-4/3 w-1/3 shrink-0 self-start overflow-hidden md:aspect-video",
          isGrid ? "md:w-full" : "md:w-1/2",
          lead && "max-md:aspect-video max-md:w-full",
          // No picture: text only, except where the tile keeps a grid aligned.
          !image && (isGrid ? "max-md:hidden" : "hidden"),
          classNameThumbnail,
        )}
      >
        {image ? (
          <Image
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            src={image}
            alt=""
            fill
            sizes={sizes}
            preload={preload}
          />
        ) : (
          <Image
            className="absolute inset-0 m-auto h-1/3 w-auto opacity-20 grayscale"
            src="/icon.png"
            alt=""
            width={96}
            height={96}
          />
        )}
        {(news?.youtube || news?.video?.url) && (
          <div className="absolute inset-0 m-auto flex aspect-square h-2/5 max-h-20 items-center justify-center rounded-full border bg-black/50 text-white">
            <Play className="size-1/2" strokeWidth={2} />
          </div>
        )}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          isGrid && "md:py-4",
          classNameContent,
        )}
      >
        <div
          className={cn(
            "md:mb-[0.5em] md:border-s-2 md:ps-2",
            lead && "mb-[0.5em] border-s-2 ps-2",
          )}
        >
          <h3
            className={cn(
              "mb-[0.25em] line-clamp-4 text-[1.125em] leading-snug font-semibold group-hover:text-blue-900 md:line-clamp-3 dark:group-hover:text-blue-300",
              classNameTitle,
            )}
          >
            {news?.sub_title && (
              <>
                <span className="text-red-700 dark:text-red-400">
                  {news.sub_title}
                </span>
                <Dot className="text-muted-foreground inline-block size-[1em]" />
              </>
            )}
            <span>{news?.title}</span>
          </h3>
          <div className="text-muted-foreground meta-line text-[0.8125rem] leading-normal">
            {date && <span>{date}</span>}
            {news?.category?.name && <span>{news.category.name}</span>}
            {news?.fact_checked && (
              <span className="flex items-center gap-1 text-green-700 dark:text-green-400">
                <CheckCircle size={13} />
                যাচাইকৃত
              </span>
            )}
          </div>
        </div>
        {description && (
          <p
            className={cn(
              "text-muted-foreground line-clamp-3 text-[0.875em] leading-normal",
              !lead && "max-md:hidden",
              classNameDescription,
            )}
          >
            {description}
          </p>
        )}
      </div>
    </Link>
  );
};

export default NewsCard;
