"use client";

import NewsCard from "@/components/cards/NewsCard";
import NewsCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCardSkeleton";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import LoadError from "@/components/ui/LoadError";
import {
  deleteBookmark,
  fetchMyBookmarks,
  fetchMyReadingLists,
  moveBookmarkToReadingList,
  updateBookmark,
} from "@/services/bookmark.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "react-toastify";

const LIMIT = 20;

const BookmarksSection: React.FC = () => {
  const queryClient = useQueryClient();

  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["my-bookmarks", "all"],
    queryFn: ({ pageParam }) =>
      fetchMyBookmarks({ page: pageParam, limit: LIMIT }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }, _pages, page) =>
      page * LIMIT < (meta?.total || 0) ? page + 1 : undefined,
  });
  const { data: readingLists } = useQuery({
    queryKey: ["my-reading-lists"],
    queryFn: fetchMyReadingLists,
  });

  const { mutate: run, isPending: isSaving } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-reading-lists"] });
      return queryClient.invalidateQueries({ queryKey: ["my-bookmarks"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  if (isPending) {
    return (
      <div className="news-list">
        {[1, 2, 3, 4].map((key) => (
          <NewsCardSkeleton key={key} type="list" />
        ))}
      </div>
    );
  }
  if (isError) return <LoadError onRetry={refetch} />;

  const bookmarks = data.pages.flatMap((page) => page.data || []);
  const lists = readingLists?.data || [];

  if (!bookmarks.length) {
    return (
      <p className="text-muted-foreground">
        এখনো কোনো সংবাদ সংরক্ষণ করেননি। পরে পড়ার জন্য সংবাদের নিচের বুকমার্ক
        বোতামে চাপ দিন।
      </p>
    );
  }

  return (
    <>
      <h2 className="sr-only">সংবাদ</h2>
      <ul className="news-list">
        {bookmarks.map(({ _id, news, notes, is_read, reading_list }) => (
          <li key={_id} className="space-y-3">
            {news ? (
              <NewsCard
                type="list"
                news={news}
                classNameThumbnail="md:w-1/4"
                classNameDescription="line-clamp-2"
              />
            ) : (
              <p className="text-muted-foreground">
                এই সংবাদটি সরিয়ে নেওয়া হয়েছে।
              </p>
            )}
            {notes && (
              <p className="bg-muted rounded-md p-3 text-sm">{notes}</p>
            )}

            <div className="flex items-center gap-2">
              {news && (
                <Button
                  variant="outline"
                  className="foreground border-input max-md:h-11"
                  aria-pressed={is_read}
                  disabled={isSaving}
                  onClick={() =>
                    run(() => updateBookmark(_id, { is_read: !is_read }))
                  }
                >
                  {is_read && <Check size={16} />} পড়েছি
                </Button>
              )}
              {news && !!lists.length && (
                <FormControl
                  as="select"
                  aria-label="পাঠতালিকা"
                  className="min-w-0 flex-1 md:max-w-60"
                  value={reading_list || ""}
                  disabled={isSaving}
                  onChange={(e) => {
                    const listId = e.target.value || null;
                    run(() => moveBookmarkToReadingList(_id, listId));
                  }}
                >
                  <option value="">
                    {reading_list ? "কোনো তালিকায় নয়" : "তালিকায় রাখুন"}
                  </option>
                  {lists.map((list) => (
                    <option key={list._id} value={list._id}>
                      {list.name}
                    </option>
                  ))}
                </FormControl>
              )}
              <Button
                variant="outline"
                shape="icon"
                className="foreground border-input ms-auto shrink-0 max-md:h-11"
                aria-label="সংরক্ষণ থেকে সরান"
                title="সংরক্ষণ থেকে সরান"
                disabled={isSaving}
                onClick={() => run(() => deleteBookmark(_id))}
              >
                <Trash2 size={18} />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {hasNextPage && (
        <div className="mt-6 text-center">
          <Button
            variant="outline"
            className="foreground"
            isLoading={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            আরও দেখুন
          </Button>
        </div>
      )}

      {!lists.length && (
        <p className="text-muted-foreground mt-6 border-t pt-4 text-sm">
          বিষয় ধরে গুছিয়ে রাখতে{" "}
          <Link
            href="/user/reading-lists"
            className="text-foreground underline underline-offset-4"
          >
            একটি পাঠতালিকা তৈরি করুন
          </Link>
          ।
        </p>
      )}
    </>
  );
};

export default BookmarksSection;
