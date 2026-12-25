"use client";

import ReadingListCard from "@/components/(common)/reading-lists-page/ReadingListCard";
import ReadingListForm from "@/components/(common)/reading-lists-page/ReadingListForm";
import RowsSkeleton from "@/components/skeletons/cards-skeleton/RowsSkeleton";
import { Button } from "@/components/ui/Button";
import LoadError from "@/components/ui/LoadError";
import {
  fetchFollowedReadingLists,
  fetchMyReadingLists,
} from "@/services/bookmark.service";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const MyReadingListsSection: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["my-reading-lists"],
    queryFn: fetchMyReadingLists,
  });
  const { data: followed } = useQuery({
    queryKey: ["followed-reading-lists"],
    queryFn: fetchFollowedReadingLists,
  });

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold md:text-3xl">পাঠতালিকা</h1>
        {!isCreating && (
          <Button onClick={() => setIsCreating(true)}>
            <Plus size={16} /> নতুন তালিকা
          </Button>
        )}
      </div>

      {isCreating && (
        <div className="mb-8 border-b pb-8">
          <ReadingListForm onClose={() => setIsCreating(false)} />
        </div>
      )}

      {isPending ? (
        <RowsSkeleton />
      ) : isError ? (
        <LoadError onRetry={refetch} />
      ) : data.data?.length ? (
        <>
          <h2 className="sr-only">আমার তালিকা</h2>
          <ul className="news-list">
            {data.data.map((list) => (
              <li key={list._id}>
                <ReadingListCard list={list} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground">
          এখনো কোনো তালিকা নেই। একটি তালিকা তৈরি করে সংরক্ষিত সংবাদ বিষয় ধরে
          গুছিয়ে রাখুন।
        </p>
      )}

      {!!followed?.data?.length && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">অনুসরণ করা তালিকা</h2>
          <ul className="news-list">
            {followed.data.map((list) => (
              <li key={list._id}>
                <ReadingListCard list={list} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-10 text-sm">
        <Link
          href="/reading-lists"
          className="inline-block py-2 underline underline-offset-4"
        >
          অন্য পাঠকদের তালিকা দেখুন
        </Link>
      </p>
    </>
  );
};

export default MyReadingListsSection;
