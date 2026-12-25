import Logo from "@/components/partials/Logo";
import { cn } from "@/lib/utils";
import { TNews } from "@/types/news.type";
import { addHeadingIds } from "@/utils/addHeadingIds";
import { formatDate } from "@/utils/formatDate";
import { getNewsImage } from "@/utils/getNewsImage";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import { parseYouTubeUrl } from "@/utils/youtubeUrlUtils";
import { CheckCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import Print from "../NewsActionSection/print";
import Reaction from "../NewsActionSection/reaction";
import Save from "../NewsActionSection/save";
import Share from "../NewsActionSection/share";
import View from "../NewsActionSection/view";
import PollWidget from "../PollWidget";
import RecentNewsSection from "../RecentNewsSection";
import SuggestionNews from "../SuggestionNewsSection";
import FollowAuthorButton from "./FollowAuthorButton";
import VideoThumbnailPlayer from "./VideoThumbnailPlayer";

type TNewsSectionProps = {
  news: Partial<TNews>;
  /** Stories from the same section, for the xl sidebar. */
  related?: TNews[];
};

// Shorter articles don't need a table of contents.
const MIN_HEADINGS_FOR_TOC = 3;

const NewsDetailsSection: React.FC<TNewsSectionProps> = ({ news, related }) => {
  const { author, writer, category, event, sources, tags } = news;

  const image = getNewsImage(news);
  const embedUrl =
    news.youtube && parseYouTubeUrl(news.youtube, { autoplay: true }).url;
  const videoUrl = embedUrl || news.video?.url;

  // Server-side: give content headings ids and build the table of contents.
  const { html: content, headings } = addHeadingIds(news.content || "");
  // Imported articles are plain text, where a newline is the only paragraph
  // mark; in editor HTML newlines mean nothing.
  const isPlainText = !/<(p|div|h[1-6]|ul|ol|table|blockquote|br)\b/i.test(
    content,
  );

  return (
    <div className="container grid grid-cols-1 gap-6 xl:grid-cols-12">
      <aside className="hidden space-y-6 xl:col-span-3 xl:block print:hidden">
        {category && (
          <Link
            className="block w-fit text-lg underline hover:text-blue-900 dark:hover:text-blue-300"
            href={`/category/${category.slug}`}
          >
            {category.name}
          </Link>
        )}
        {event && (
          <div className="bg-muted rounded-lg p-4">
            <p className="text-muted-foreground text-sm">ইভেন্ট</p>
            <Link
              href={`/event/${event.slug}`}
              className="text-lg font-bold hover:underline"
            >
              {event.name}
            </Link>
          </div>
        )}
        <SuggestionNews data={related} />
      </aside>

      <article className="mx-auto w-full max-w-3xl min-w-0 space-y-5 md:space-y-6 xl:col-span-6 xl:max-w-none print:max-w-none">
        <Logo className="hidden text-xl print:flex" />

        <header className="space-y-3 md:space-y-4">
          {news.sub_title && (
            <p className="text-lg text-red-700 dark:text-red-400">
              {news.sub_title}
            </p>
          )}
          <h1 className="text-2xl leading-tight font-bold text-balance md:text-4xl">
            {news.title}
          </h1>
          {news.description && (
            <p className="text-lg leading-relaxed">{news.description}</p>
          )}

          <div className="space-y-1.5 pt-1">
            {(author?.name || writer) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-semibold">
                  {[author?.name, writer].filter(Boolean).join(", ")}
                </span>
                {author?._id && <FollowAuthorButton authorId={author._id} />}
              </div>
            )}
            {/* On phones each date has its own line, so the row does not re-wrap when the web font arrives. */}
            <div className="meta-line text-muted-foreground gap-y-1 text-sm">
              {news.published_at && (
                <span className="max-sm:basis-full">
                  প্রকাশিত:{" "}
                  <time dateTime={new Date(news.published_at).toISOString()}>
                    {formatDate(news.published_at, "datetime")}
                  </time>
                </span>
              )}
              {news.is_edited && news.edited_at && (
                <span className="max-sm:basis-full">
                  আপডেট:{" "}
                  <time dateTime={new Date(news.edited_at).toISOString()}>
                    {formatDate(news.edited_at, "datetime")}
                  </time>
                </span>
              )}
              {!!news.reading_time && (
                <span>পড়তে {toBanglaNumber(news.reading_time)} মিনিট</span>
              )}
              {news.fact_checked && (
                <span className="flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
                  <CheckCircle size={14} />
                  তথ্য যাচাইকৃত
                </span>
              )}
              {category && (
                <span className="xl:hidden">
                  <Link
                    href={`/category/${category.slug}`}
                    className="text-foreground font-semibold hover:underline"
                  >
                    {category.name}
                  </Link>
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Rendered once for every screen size (each widget fetches/records on mount). */}
        <div className="flex items-center justify-between gap-4 border-y py-2 print:hidden">
          <div className="flex items-center gap-2 md:gap-3">
            <Reaction news={news} />
            <Save news={news} />
            <Share news={news} />
            <Print />
          </div>
          <View news={news} />
        </div>

        {(videoUrl || image) && (
          // Edge to edge on phones.
          <figure className="max-md:-mx-4">
            <div className="overflow-hidden md:rounded-md">
              {videoUrl ? (
                <VideoThumbnailPlayer
                  url={videoUrl}
                  thumbnail={image}
                  title={news.title}
                  isDirectVideo={!embedUrl}
                />
              ) : (
                <Image
                  src={image!}
                  alt={news.title || ""}
                  width={1200}
                  height={675}
                  className="bg-muted aspect-video h-auto w-full object-cover"
                  sizes="(min-width: 1280px) 50vw, (min-width: 768px) 768px, 100vw"
                  preload
                />
              )}
            </div>
            {news.thumbnail?.caption && (
              <figcaption className="text-muted-foreground px-4 pt-2 text-sm md:px-0">
                {news.thumbnail.caption}
              </figcaption>
            )}
          </figure>
        )}

        {headings.length >= MIN_HEADINGS_FOR_TOC && (
          <details className="bg-muted rounded-md px-4 print:hidden">
            <summary className="cursor-pointer py-3 font-semibold">
              সূচিপত্র
            </summary>
            <ul className="space-y-1 pb-3">
              {headings.map(({ id, text, level }) => (
                <li key={id} className={cn({ "ms-4": level === "h3" })}>
                  <a href={`#${id}`} className="block py-1.5 hover:underline">
                    {text}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Article HTML is sanitized by the backend on write (the trust
            boundary); only heading ids are added here. */}
        <div
          dangerouslySetInnerHTML={{ __html: content }}
          className={cn(
            "prose prose-lg prose-neutral dark:prose-invert max-w-none wrap-break-word [--tw-prose-body:var(--foreground)]",
            "prose-headings:scroll-mt-20 prose-h2:mt-8 prose-h2:mb-3 prose-h2:text-2xl prose-h3:mt-6 prose-h3:mb-2 prose-h3:text-xl",
            // Bangla has no italic; the browser would only slant the letters.
            "prose-blockquote:not-italic",
            "[&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full [&_table]:block [&_table]:overflow-x-auto",
            { "whitespace-pre-line": isPlainText },
          )}
        />

        {!!sources?.length && (
          <section className="border-t pt-5">
            <h2 className="mb-3 text-lg font-bold">সূত্র</h2>
            <ul className="space-y-2">
              {sources.map(({ name, url, credibility }, index) => (
                <li key={index}>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 underline dark:text-blue-400"
                    >
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                  {!!credibility && (
                    <span className="text-muted-foreground text-sm">
                      {" "}
                      (নির্ভরযোগ্যতা {toBanglaNumber(credibility)}%)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {!!tags?.length && (
          <ul aria-label="ট্যাগ" className="flex flex-wrap gap-2 print:hidden">
            {tags.map((tag) => (
              <li
                key={tag}
                className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-sm"
              >
                #{tag}
              </li>
            ))}
          </ul>
        )}

        {/* Renders nothing if this article has no attached poll. */}
        <PollWidget newsId={news._id} />
      </article>

      <aside className="hidden xl:col-span-3 xl:block print:hidden">
        <RecentNewsSection />
      </aside>
    </div>
  );
};

export default NewsDetailsSection;
