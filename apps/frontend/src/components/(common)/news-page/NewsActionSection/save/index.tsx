"use client";

import useUser from "@/hooks/states/useUser";
import { cn } from "@/lib/utils";
import {
  createBookmark,
  deleteBookmark,
  fetchMyBookmarks,
} from "@/services/bookmark.service";
import { TNews } from "@/types/news.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { useRouter } from "next/navigation";
import React from "react";
import { toast } from "react-toastify";

type SaveProps = {
  news: Partial<TNews>;
};

const Save: React.FC<SaveProps> = ({ news }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const isSignedIn = !!user?.isAuthenticated;
  const newsId = news._id;

  // There is no "is this article saved" endpoint: ask for the reader's
  // bookmarks of this article (unknown params become a filter in the API).
  const queryKey = ["bookmark", newsId];
  const { data, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetchMyBookmarks({ news: newsId }),
    enabled: isSignedIn && !!newsId,
  });
  const bookmark = data?.data?.[0];

  const { mutate: toggleBookmark, isPending } = useMutation({
    mutationFn: () =>
      bookmark ? deleteBookmark(bookmark._id) : createBookmark(newsId!),
    onSuccess: () => {
      toast.success(
        bookmark ? "সংরক্ষণ থেকে সরানো হয়েছে" : "সংবাদটি সংরক্ষণ করা হয়েছে",
      );
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["my-bookmarks"] });
    },
    onError: () => toast.error("কাজটি করা যায়নি। আবার চেষ্টা করুন।"),
  });

  const handleClick = () => {
    if (!isSignedIn) {
      router.push(
        `/auth/sign-in?redirect=${encodeURIComponent(`/news/${news.slug}`)}`,
      );
      return;
    }
    toggleBookmark();
  };

  return (
    <button
      type="button"
      disabled={isPending || isFetching}
      onClick={handleClick}
      aria-pressed={!!bookmark}
      aria-label="সংবাদটি সংরক্ষণ করুন"
      title={bookmark ? "সংরক্ষণ থেকে সরান" : "সংরক্ষণ করুন"}
      className="bg-muted flex size-11 cursor-pointer items-center justify-center rounded-md disabled:opacity-60 md:size-10"
    >
      <Bookmark className={cn("size-5", { "fill-current": bookmark })} />
    </button>
  );
};

export default Save;
