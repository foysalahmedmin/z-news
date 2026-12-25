import OperationClient from "@/components/(common)/search-page/OperationClient";
import NewsMoreSection from "@/components/sections/NewsMoreSection";
import { fetchCategories } from "@/services/category.service";
import { fetchBulkNews } from "@/services/news.service";
import { TSearchQuery } from "@/types/news.type";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "অনুসন্ধান",
  alternates: { canonical: "/search" },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const SearchPage = async ({ searchParams }: Props) => {
  const params = await searchParams;
  const read = (key: keyof TSearchQuery, pattern?: RegExp) => {
    const value = params[key];
    return typeof value === "string" && (!pattern || pattern.test(value))
      ? { [key]: value }
      : {};
  };
  const query: TSearchQuery = {
    ...read("search"),
    ...read("category"),
    ...read("published_at_gte", DAY),
    ...read("published_at_lte", DAY),
    ...read("sort", /^published_at$/),
  };

  const [categories, results] = await Promise.all([
    fetchCategories({ limit: 100 }),
    fetchBulkNews({ sort: "-published_at", ...query, page: 1, limit: 12 }),
  ]);

  return (
    <div className="min-h-[calc(100vh-4rem)] py-4 md:min-h-[calc(100vh-8rem)] md:py-8">
      <div className="container">
        <OperationClient
          query={query}
          categories={categories.data || []}
          total={Number(results.meta?.total) || 0}
        />
      </div>
      {results.data?.length ? (
        <NewsMoreSection
          key={JSON.stringify(query)}
          type="list"
          query={query}
          initial={results}
        />
      ) : (
        <p className="text-muted-foreground container py-16 text-center">
          {results.success
            ? "কোনো সংবাদ পাওয়া যায়নি। অন্য শব্দ, বিভাগ বা তারিখ দিয়ে দেখুন।"
            : "সংবাদ আনা যায়নি। একটু পরে আবার চেষ্টা করুন।"}
        </p>
      )}
    </div>
  );
};

export default SearchPage;
