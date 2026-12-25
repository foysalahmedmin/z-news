"use client";

import ReadingListForm from "@/components/(common)/reading-lists-page/ReadingListForm";
import NewsCard from "@/components/cards/NewsCard";
import NewsCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCardSkeleton";
import { Button } from "@/components/ui/Button";
import useUser from "@/hooks/states/useUser";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteReadingList,
  fetchReadingList,
  followReadingList,
  unfollowReadingList,
} from "@/services/bookmark.service";
import type { TReadingList } from "@/types/bookmark.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";

type ReadingListDetailsProps = { id: string; initialList?: TReadingList };

const ReadingListDetails: React.FC<ReadingListDetailsProps> = ({
  id,
  initialList,
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { user } = useUser();
  const [isEditing, setIsEditing] = useState(false);

  const viewerId = user?.info?._id;
  const signIn = `/auth/sign-in?redirect=${encodeURIComponent(`/reading-lists/${id}`)}`;

  const queryKey = ["reading-list", id];
  const { data, error, isPending } = useQuery({
    queryKey,
    queryFn: async () => (await fetchReadingList(id)).data,
    initialData: initialList,
    // The server's copy is a guest's view and up to a minute old.
    staleTime: 0,
    retry: false,
  });
  // Deleted or made private meanwhile: don't keep showing the server's copy.
  const status = (error as { response?: { status: number } } | null)?.response
    ?.status;
  const list = status === 404 || status === 403 ? undefined : data;

  const isFollowing = !!viewerId && !!list?.followers.includes(viewerId);

  const { mutate: toggleFollow, isPending: isToggling } = useMutation({
    mutationFn: () =>
      isFollowing ? unfollowReadingList(id) : followReadingList(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followed-reading-lists"] });
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const { mutate: remove, isPending: isRemoving } = useMutation({
    mutationFn: () => deleteReadingList(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-reading-lists"] });
      queryClient.invalidateQueries({ queryKey: ["my-bookmarks"] });
      router.push("/user/reading-lists");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const handleRemove = async () => {
    const isConfirmed = await confirm({
      title: "তালিকাটি মুছে ফেলবেন?",
      message: "সংবাদগুলো আপনার সংরক্ষণে থেকে যাবে।",
      confirmText: "মুছে ফেলুন",
      cancelText: "বাতিল",
    });
    if (isConfirmed) remove();
  };

  if (isPending) {
    return (
      <div className="news-list">
        {[1, 2, 3, 4].map((key) => (
          <NewsCardSkeleton key={key} type="list" />
        ))}
      </div>
    );
  }

  if (!list) {
    return (
      <div className="space-y-4 py-10 text-center">
        <h1 className="text-2xl font-bold">তালিকাটি দেখা যাচ্ছে না</h1>
        <p className="text-muted-foreground">
          এটি মুছে ফেলা হয়েছে, অথবা এটি কারও ব্যক্তিগত তালিকা।
        </p>
        {!viewerId && (
          <Link href={signIn} className="inline-block">
            <Button asChild>আপনার তালিকা হলে সাইন ইন করুন</Button>
          </Link>
        )}
      </div>
    );
  }

  const owner = typeof list.user === "object" ? list.user : undefined;
  const isOwner = !!viewerId && owner?._id === viewerId;
  // The API keeps them in the order they were added.
  const stories = list.bookmarks.filter(({ news }) => news).reverse();

  return (
    <>
      {isEditing ? (
        <div className="mb-8">
          <h1 className="mb-4 text-2xl font-bold">তালিকা সম্পাদনা</h1>
          <ReadingListForm list={list} onClose={() => setIsEditing(false)} />
        </div>
      ) : (
        <header className="mb-8 space-y-2">
          <h1 className="text-2xl font-bold md:text-3xl">{list.name}</h1>
          {list.description && (
            <p className="text-muted-foreground">{list.description}</p>
          )}
          <div className="text-muted-foreground meta-line text-sm">
            {owner && (
              <Link
                href={`/profile/${owner._id}`}
                className="hover:text-foreground"
              >
                {owner.name}
              </Link>
            )}
            <span>{toBanglaNumber(stories.length)}টি সংবাদ</span>
            {!!list.followers.length && (
              <span>
                {toBanglaNumber(list.followers.length)} জন অনুসরণ করছেন
              </span>
            )}
            {!list.is_public && <span>ব্যক্তিগত</span>}
          </div>
          <div className="flex gap-2 pt-2">
            {isOwner ? (
              <>
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  সম্পাদনা
                </Button>
                <Button
                  variant="outline"
                  className="danger"
                  isLoading={isRemoving}
                  onClick={handleRemove}
                >
                  মুছে ফেলুন
                </Button>
              </>
            ) : (
              <Button
                variant={isFollowing ? "outline" : "default"}
                aria-pressed={isFollowing}
                isLoading={isToggling}
                onClick={() =>
                  viewerId ? toggleFollow() : router.push(signIn)
                }
              >
                {isFollowing ? "অনুসরণ করছেন" : "তালিকাটি অনুসরণ করুন"}
              </Button>
            )}
          </div>
        </header>
      )}

      {stories.length ? (
        <>
          <h2 className="sr-only">সংবাদ</h2>
          <div className="news-list border-t pt-4">
            {stories.map(({ _id, news }) => (
              <NewsCard
                key={_id}
                type="list"
                news={news!}
                classNameThumbnail="md:w-1/3"
              />
            ))}
          </div>
        </>
      ) : (
        <p className="text-muted-foreground border-t py-10 text-center">
          এই তালিকায় এখনো কোনো সংবাদ নেই।
          {isOwner && (
            <>
              {" "}
              <Link
                href="/user/bookmarks"
                className="text-foreground underline underline-offset-4"
              >
                সংরক্ষিত সংবাদ
              </Link>{" "}
              থেকে যোগ করুন।
            </>
          )}
        </p>
      )}
    </>
  );
};

export default ReadingListDetails;
