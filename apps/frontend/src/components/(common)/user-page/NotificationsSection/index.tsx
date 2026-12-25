"use client";

import RowsSkeleton from "@/components/skeletons/cards-skeleton/RowsSkeleton";
import { Button } from "@/components/ui/Button";
import LoadError from "@/components/ui/LoadError";
import useUnreadNotificationCount from "@/hooks/useUnreadNotificationCount";
import { cn } from "@/lib/utils";
import {
  deleteNotificationRecipientBySelf,
  fetchNotificationRecipientsBySelf,
  readAllNotificationRecipientBySelf,
  updateNotificationRecipientBySelf,
} from "@/services/notification-recipient.service";
import { formatDate } from "@/utils/formatDate";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";

const LIMIT = 20;
const FILTERS = [
  { label: "সব", is_read: undefined },
  { label: "অপঠিত", is_read: false },
  { label: "পঠিত", is_read: true },
];
const ICON_BUTTON =
  "text-muted-foreground hover:text-foreground flex size-11 cursor-pointer items-center justify-center disabled:opacity-50";

const NotificationsSection: React.FC = () => {
  const queryClient = useQueryClient();
  const { count: unread } = useUnreadNotificationCount();
  const [filter, setFilter] = useState(FILTERS[0]);

  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["notifications", "mine", filter.is_read],
    queryFn: ({ pageParam }) =>
      fetchNotificationRecipientsBySelf({
        page: pageParam,
        limit: LIMIT,
        is_read: filter.is_read,
      }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }, _pages, page) =>
      page * LIMIT < (meta?.total || 0) ? page + 1 : undefined,
  });

  const { mutate: run, isPending: isSaving } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications-count"] });
      return queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const items = data?.pages.flatMap((page) => page.data || []) || [];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2 border-b">
        <div role="group" aria-label="কোন বিজ্ঞপ্তি দেখাবে" className="flex">
          {FILTERS.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={cn(
                "-mb-px min-h-11 cursor-pointer border-b-2 border-transparent px-3",
                filter === option
                  ? "border-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {unread > 0 && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => run(readAllNotificationRecipientBySelf)}
            className="min-h-11 cursor-pointer text-sm underline underline-offset-4 disabled:opacity-50"
          >
            সব পঠিত করুন
          </button>
        )}
      </div>

      {isPending ? (
        <RowsSkeleton />
      ) : isError ? (
        <LoadError onRetry={refetch} />
      ) : items.length ? (
        <ul className="divide-y">
          {items.map(({ _id, notification, metadata, is_read, created_at }) => {
            // Only addresses on this site; the rest is shown as plain text.
            const href = /^\/(?!\/)/.test(metadata?.url || "")
              ? metadata!.url!
              : undefined;
            const markRead = () =>
              run(() =>
                updateNotificationRecipientBySelf(_id, { is_read: true }),
              );

            return (
              <li key={_id} className="flex items-start gap-1 py-3">
                <div className="min-w-0 flex-1 py-1">
                  <p className={cn("break-words", !is_read && "font-semibold")}>
                    {!is_read && (
                      <span className="bg-primary me-2 inline-block size-2 rounded-full align-middle">
                        <span className="sr-only">অপঠিত</span>
                      </span>
                    )}
                    {href ? (
                      <Link
                        href={href}
                        onClick={is_read ? undefined : markRead}
                        className="hover:underline"
                      >
                        {notification?.title}
                      </Link>
                    ) : (
                      notification?.title
                    )}
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm break-words">
                    {notification?.message}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[0.8125rem]">
                    {formatDate(created_at)}
                  </p>
                </div>
                {!is_read && (
                  <button
                    type="button"
                    aria-label="পঠিত করুন"
                    title="পঠিত করুন"
                    disabled={isSaving}
                    onClick={markRead}
                    className={ICON_BUTTON}
                  >
                    <Check size={18} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="বিজ্ঞপ্তিটি মুছুন"
                  title="মুছুন"
                  disabled={isSaving}
                  onClick={() =>
                    run(() => deleteNotificationRecipientBySelf(_id))
                  }
                  className={ICON_BUTTON}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground py-6">
          {filter.is_read === false
            ? "সব বিজ্ঞপ্তি পড়া হয়ে গেছে।"
            : "কোনো বিজ্ঞপ্তি নেই।"}
        </p>
      )}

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
    </>
  );
};

export default NotificationsSection;
