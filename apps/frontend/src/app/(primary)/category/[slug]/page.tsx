import CategoryNewsPageHeaderSection from "@/components/(common)/category-page/CategoryNewsPageHeaderSection";
import CategoryNewsSection from "@/components/sections/CategoryNewsSection";
import NewsLeadGridSection, {
  LEAD_GRID_ITEMS,
} from "@/components/sections/NewsLeadGridSection";
import NewsMoreSection from "@/components/sections/NewsMoreSection";
import CategoryNewsSectionSkeleton from "@/components/skeletons/sections-skeleton/CategoryNewsSectionSkeleton";
import { fetchCategory } from "@/services/category.service";
import { fetchBulkNews } from "@/services/news.service";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 300;

// No category pages at build time; each is rendered on first visit, then
// served from the ISR cache (revalidated on demand by tag).
export const generateStaticParams = async () => [];

export const generateMetadata = async ({ params }: Props) => {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const { data } = await fetchCategory(decodedSlug);
  if (!data) return { title: "বিভাগ পাওয়া যায়নি" };
  return {
    title: data.name,
    description: data.description || `${data.name} বিভাগের সর্বশেষ সংবাদ।`,
  };
};

const CategoryNewPage = async ({ params }: Props) => {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const { data } = await fetchCategory(decodedSlug);
  if (!data) notFound();

  // First page of the archive is server-rendered so its links are in the HTML.
  const [leadNews, moreNews] = await Promise.all([
    fetchBulkNews({
      page: 1,
      limit: LEAD_GRID_ITEMS,
      category: data._id,
      sort: "-is_featured,-published_at",
    }),
    fetchBulkNews({
      page: 1,
      limit: 15,
      category: data._id,
      sort: "-published_at",
    }),
  ]);

  return (
    <div className="min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-8rem)]">
      <CategoryNewsPageHeaderSection category={data} />
      <div className="space-y-8 py-4 md:space-y-16 md:py-10">
        {leadNews.data?.length ? (
          <NewsLeadGridSection data={leadNews.data} />
        ) : (
          <p className="text-muted-foreground container py-10 text-center">
            এই বিভাগে এখনো কোনো সংবাদ নেই।
          </p>
        )}

        {data.children?.map((category) => (
          <Suspense
            key={category._id}
            fallback={<CategoryNewsSectionSkeleton />}
          >
            <CategoryNewsSection
              category={category}
              shown={leadNews.data?.map((item) => item._id)}
            />
          </Suspense>
        ))}

        <div className="container">
          <hr />
        </div>

        <NewsMoreSection
          query={{ category: data._id }}
          initial={moreNews}
          excludeIds={leadNews.data?.map((item) => item._id)}
        />
      </div>
    </div>
  );
};

export default CategoryNewPage;
