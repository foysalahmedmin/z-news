import NewsFeaturedSection from "@/components/(common)/home-page/NewsFeaturedSection";
import NewsTicker from "@/components/(common)/home-page/NewsTicker";
import CategoryNewsSection from "@/components/sections/CategoryNewsSection";
import EventNewsSection from "@/components/sections/EventNewsSection";
import { PHONE_ITEMS } from "@/components/sections/NewsLayouts";
import CategoryNewsSectionSkeleton from "@/components/skeletons/sections-skeleton/CategoryNewsSectionSkeleton";
import { SEO } from "@/config";
import { fetchCategories } from "@/services/category.service";
import { fetchEvents } from "@/services/event.service";
import { fetchBulkNewsBreaks } from "@/services/news-break.service";
import { fetchBulkNewsHeadlines } from "@/services/news-headline.service";
import { fetchSectionNews } from "@/services/news.service";
import { TNews } from "@/types/news.type";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: SEO.title,
    description: SEO.description,
    type: "website",
    locale: "bn_BD",
    siteName: "Z-News",
    images: [SEO.image],
  },
};

// Fresh content arrives through on-demand revalidation (app/api/revalidate).
export const revalidate = 300;

const getIds = (news: TNews[]) => news.map(({ _id }) => _id!);

const HomePage: React.FC = async () => {
  const [breaks, headlines, { data: events }, { data: categories }, featured] =
    await Promise.all([
      fetchBulkNewsBreaks({ page: 1, limit: 5, sort: "-published_at" }),
      fetchBulkNewsHeadlines({ page: 1, limit: 10, sort: "-published_at" }),
      fetchEvents({
        page: 1,
        limit: 1,
        sort: "-published_at",
        is_featured: true,
      }),
      fetchCategories({
        page: 1,
        limit: 15,
        sort: "sequence",
        is_featured: true,
      }),
      fetchSectionNews({ is_featured: true }, 5),
    ]);

  // Each section skips the stories readers have already seen further up.
  const event = events?.[0];
  const eventNews = event
    ? await fetchSectionNews(
        { event: event._id },
        event.layout === "minimal" ? 6 : event.layout === "featured" ? 7 : 5,
        getIds(featured),
      )
    : [];
  const top = getIds([...featured, ...eventNews]);
  const latest = await fetchSectionNews({}, 10, top);
  const shown = [...top, ...getIds(latest.slice(0, PHONE_ITEMS))];

  return (
    <div className="min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-8rem)]">
      <h1 className="sr-only">Z-News: সর্বশেষ সংবাদ</h1>
      <NewsTicker
        label="ব্রেকিং নিউজ"
        items={breaks.data}
        className="bg-red-700 text-white"
        classNameLabel="bg-red-800"
      />
      <NewsTicker
        label="শিরোনাম"
        items={headlines.data}
        className="bg-card text-card-foreground"
        classNameLabel="bg-primary text-primary-foreground"
      />
      {event && <EventNewsSection event={event} data={eventNews} />}

      <div className="space-y-8 py-4 md:space-y-16 md:py-10">
        <NewsFeaturedSection data={featured} />

        <CategoryNewsSection
          category={{ name: "সাম্প্রতিক সংবাদ", icon: "clock" }}
          news={latest}
        />

        {categories?.map((category) => (
          <Suspense
            key={category._id}
            fallback={<CategoryNewsSectionSkeleton />}
          >
            <CategoryNewsSection category={category} shown={shown} />
          </Suspense>
        ))}
      </div>
    </div>
  );
};

export default HomePage;
