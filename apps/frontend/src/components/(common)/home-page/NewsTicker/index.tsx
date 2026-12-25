import Marquee from "@/components/ui/Marquee";
import { cn } from "@/lib/utils";
import Link from "next/link";
import React from "react";

type NewsTickerProps = {
  label: string;
  items?: { _id: string; news?: { slug?: string; title?: string } }[];
  className?: string;
  classNameLabel?: string;
};

// One line at every screen size: a fixed label, then scrolling headlines.
const NewsTicker: React.FC<NewsTickerProps> = ({
  label,
  items,
  className,
  classNameLabel,
}) => {
  if (!items?.length) return null;

  return (
    <section aria-label={label} className={cn("shadow", className)}>
      <div className="container flex h-10 items-center max-md:px-0 md:h-12">
        <h2
          className={cn(
            "flex h-full shrink-0 items-center gap-2 px-4 text-sm font-bold whitespace-nowrap md:text-base",
            classNameLabel,
          )}
        >
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full rounded-full bg-current opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2.5 rounded-full bg-current" />
          </span>
          {label}
        </h2>
        <Marquee
          className="min-w-0 flex-1 mask-x-from-[calc(100%-1.5rem)] mask-x-to-100%"
          duration={Math.max(items.length * 6, 20)}
        >
          <ul className="flex whitespace-nowrap">
            {items.map(({ _id, news }) => (
              <li className="border-r border-current/30 px-4" key={_id}>
                {news?.slug ? (
                  <Link
                    href={`/news/${news.slug}`}
                    className="underline-effect current hover:underline-effect-active py-2 text-sm md:text-base"
                  >
                    {news.title}
                  </Link>
                ) : (
                  <span className="text-sm md:text-base">{news?.title}</span>
                )}
              </li>
            ))}
          </ul>
        </Marquee>
      </div>
    </section>
  );
};

export default NewsTicker;
