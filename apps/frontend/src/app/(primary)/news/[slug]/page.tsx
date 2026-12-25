import NewsCommentSection from "@/components/(common)/news-page/NewsCommentSection";
import NewsDetailsSection from "@/components/(common)/news-page/NewsDetailsSection";
import NewsMoreSection from "@/components/sections/NewsMoreSection";
import { PROJECT, SEO, URLS } from "@/config";
import { fetchBulkNews, fetchNews } from "@/services/news.service";
import { getNewsImage } from "@/utils/getNewsImage";
import { getDescription } from "@/utils/parseContentToDescription";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

// No articles at build time; each is rendered on first visit, then served
// from the ISR cache (5 min + on-demand revalidation by tag).
export const generateStaticParams = async () => [];

const toISO = (date?: Date) => date && new Date(date).toISOString();

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { slug } = await params;
  const { data } = await fetchNews(decodeURIComponent(slug));

  if (!data) return { title: "সংবাদটি পাওয়া যায়নি" };

  const url = `${URLS.app}/news/${data.slug}`;
  const title = data.meta_title || data.title;
  const description =
    data.meta_description ||
    data.description ||
    getDescription(data.content).slice(0, 160);
  const images = [getNewsImage(data) || SEO.image];

  return {
    title,
    description,
    keywords: data.tags,
    alternates: { canonical: data.canonical_url || url },
    openGraph: {
      title,
      description,
      images,
      type: "article",
      url,
      siteName: PROJECT.name,
      locale: "bn_BD",
      publishedTime: toISO(data.published_at),
      modifiedTime: toISO(data.edited_at),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
};

const NewsPage = async ({ params }: Props) => {
  const { slug } = await params;
  const { data } = await fetchNews(decodeURIComponent(slug));
  if (!data) notFound();

  // Same section, or simply the latest news when the article has no category.
  const relatedQuery = {
    news_ne: data._id,
    ...(data.category && { category: data.category._id }),
  };
  const related = await fetchBulkNews({
    ...relatedQuery,
    page: 1,
    limit: 8,
    sort: "-published_at",
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: data.title,
    description: data.description || getDescription(data.content),
    image: new URL(getNewsImage(data) || SEO.image, URLS.app).href,
    datePublished: toISO(data.published_at),
    dateModified: toISO(data.edited_at || data.published_at),
    ...(data.author?.name && {
      author: { "@type": "Person", name: data.author.name },
    }),
    publisher: {
      "@type": "Organization",
      name: PROJECT.name,
      logo: { "@type": "ImageObject", url: `${URLS.app}${SEO.image}` },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${URLS.app}/news/${data.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so a "</script>" inside any field can't close the tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="min-h-[calc(100vh-4rem)] space-y-8 py-5 md:min-h-[calc(100vh-8rem)] md:space-y-12 md:py-8">
        <NewsDetailsSection
          news={data}
          related={data.category ? related.data : undefined}
        />
        <NewsCommentSection news={data} />
        <NewsMoreSection
          title={data.category ? "সম্পর্কিত সংবাদ" : "আরও সংবাদ"}
          query={relatedQuery}
          initial={related}
          firstPageInSidebar
        />
      </div>
    </>
  );
};

export default NewsPage;
