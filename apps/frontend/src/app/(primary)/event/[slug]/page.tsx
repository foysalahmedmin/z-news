import EventNewsPageHeaderSection from "@/components/(common)/event-page/EventNewsPageHeaderSection";
import NewsLeadGridSection, {
  LEAD_GRID_ITEMS,
} from "@/components/sections/NewsLeadGridSection";
import NewsMoreSection from "@/components/sections/NewsMoreSection";
import { fetchEvent } from "@/services/event.service";
import { fetchBulkNews } from "@/services/news.service";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 300;

// No event pages at build time; each is rendered on first visit, then
// served from the ISR cache (revalidated on demand by tag).
export const generateStaticParams = async () => [];

export const generateMetadata = async ({ params }: Props) => {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const { data } = await fetchEvent(decodedSlug);
  if (!data) return { title: "ইভেন্ট পাওয়া যায়নি" };
  return {
    title: data.name,
    description: data.description || `${data.name}: সর্বশেষ সংবাদ।`,
  };
};

const EventNewPage = async ({ params }: Props) => {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const { data } = await fetchEvent(decodedSlug);
  if (!data) notFound();

  // First page of the archive is server-rendered so its links are in the HTML.
  const [leadNews, moreNews] = await Promise.all([
    fetchBulkNews({
      page: 1,
      limit: LEAD_GRID_ITEMS,
      event: data._id,
      sort: "-is_featured,-published_at",
    }),
    fetchBulkNews({
      page: 1,
      limit: 15,
      event: data._id,
      sort: "-published_at",
    }),
  ]);

  return (
    <div className="min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-8rem)]">
      <EventNewsPageHeaderSection event={data} />
      <div className="space-y-6 py-4 md:space-y-16 md:py-10">
        {leadNews.data?.length ? (
          <NewsLeadGridSection data={leadNews.data} />
        ) : (
          <p className="text-muted-foreground container py-10 text-center">
            এই ইভেন্টে এখনো কোনো সংবাদ নেই।
          </p>
        )}

        <div className="container">
          <hr />
        </div>

        <NewsMoreSection
          query={{ event: data._id }}
          initial={moreNews}
          excludeIds={leadNews.data?.map((item) => item._id)}
        />
      </div>
    </div>
  );
};

export default EventNewPage;
