import BookmarksSection from "@/components/(common)/user-page/BookmarksSection";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "সংরক্ষিত সংবাদ" };

const BookmarksPage = () => (
  <>
    <h1 className="mb-6 text-2xl font-bold md:text-3xl">সংরক্ষিত সংবাদ</h1>
    <BookmarksSection />
  </>
);

export default BookmarksPage;
