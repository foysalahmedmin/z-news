import ReadingListDetails from "@/components/(common)/reading-lists-page/ReadingListDetails";
import { fetchReadingList } from "@/services/bookmark.service";
import type { Metadata } from "next";
import { cache } from "react";

type Props = { params: Promise<{ id: string }> };

// Rendered on the first visit, then cached like the article pages.
export const generateStaticParams = async () => [];

// The server asks as a guest. It gets no private list, so the browser asks
// for that one again as the signed-in reader.
const getPublicList = cache(async (id: string) =>
  fetchReadingList(id).then(
    ({ data }) => data,
    () => undefined,
  ),
);

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const list = await getPublicList((await params).id);
  if (!list) return { title: "পাঠতালিকা", robots: { index: false } };
  return { title: list.name, description: list.description };
};

const ReadingListPage = async ({ params }: Props) => {
  const { id } = await params;

  return (
    <section className="container py-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <ReadingListDetails id={id} initialList={await getPublicList(id)} />
      </div>
    </section>
  );
};

export default ReadingListPage;
