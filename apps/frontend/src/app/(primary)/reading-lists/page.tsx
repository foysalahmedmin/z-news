import ReadingListCard from "@/components/(common)/reading-lists-page/ReadingListCard";
import { fetchPublicReadingLists } from "@/services/bookmark.service";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "পাঠকদের পাঠতালিকা",
  description: "Z-News-এর পাঠকেরা যেসব সংবাদ বেছে তালিকা করে রেখেছেন।",
};

const ReadingListsPage = async () => {
  const { data: lists } = await fetchPublicReadingLists(50).catch(() => ({
    data: [],
  }));

  return (
    <section className="container py-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 space-y-2">
          <h1 className="text-2xl font-bold md:text-3xl">পাঠকদের পাঠতালিকা</h1>
          <p className="text-muted-foreground">
            পাঠকেরা যেসব সংবাদ বেছে সবার জন্য তালিকা করেছেন।
          </p>
        </header>

        {lists?.length ? (
          <>
            <h2 className="sr-only">সব তালিকা</h2>
            <ul className="news-list">
              {lists.map((list) => (
                <li key={list._id}>
                  <ReadingListCard list={list} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-muted-foreground py-10 text-center">
            এখনো কেউ তালিকা প্রকাশ করেননি।
          </p>
        )}
      </div>
    </section>
  );
};

export default ReadingListsPage;
