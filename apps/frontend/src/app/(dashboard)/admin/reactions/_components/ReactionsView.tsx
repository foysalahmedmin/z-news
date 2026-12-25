"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import ListCard, { ListRow } from "@/components/partials/admin/ListCard";
import PageHeader from "@/components/partials/admin/PageHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import useAlert from "@/hooks/ui/useAlert";
import { formatTimeAgo } from "@/lib/utils";
import {
  deleteReaction,
  fetchReactions,
  updateReaction,
} from "@/services/admin-reaction.service";
import type { TReaction } from "@/types/admin-reaction.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import {
  Frown,
  Heart,
  Smile,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";

const ICONS = {
  like: ThumbsUp,
  dislike: ThumbsDown,
  insightful: Zap,
  funny: Smile,
  disagree: Frown,
};

const FILTERS = [
  ["all", "All"],
  ["like", "Likes"],
  ["dislike", "Dislikes"],
  ["insightful", "Insightful"],
  ["funny", "Funny"],
  ["disagree", "Disagree"],
  ["pending", "Pending"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
] as const;

type TFilter = (typeof FILTERS)[number][0];

const ReactionsView: React.FC = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState<TFilter>("all");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["reactions", { page, limit, filter }],
    queryFn: () =>
      fetchReactions({
        page,
        limit,
        ...(filter !== "all" && {
          [filter in ICONS ? "type" : "status"]: filter,
        }),
      }),
  });

  const { mutate: run } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reactions"] }),
    onError: (error: AxiosError<ErrorResponse>) =>
      toast.error(
        error.response?.data?.message || "That did not work. Try again.",
      ),
  });

  const handleDelete = async (item: TReaction) => {
    const ok = await confirm({
      title: "Delete reaction",
      message:
        "The reaction will be removed from the article. This cannot be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) run(() => deleteReaction(item._id));
  };

  return (
    <div className="space-y-6">
      <PageHeader />

      <ListCard
        header={
          <FilterTabs
            label="Reactions to show"
            options={FILTERS}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
          />
        }
        items={data?.data as TReaction[] | undefined}
        isLoading={isLoading}
        isError={isError}
        empty="No reactions here."
        paging={{
          total: Number(data?.meta?.total || 0),
          page,
          limit,
          setPage,
          setLimit,
        }}
        renderItem={(item) => {
          const Icon = ICONS[item.type] ?? Heart;

          return (
            <ListRow
              key={item._id}
              actions={
                <>
                  {item.status !== "approved" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-border"
                      onClick={() =>
                        run(() =>
                          updateReaction(item._id, { status: "approved" }),
                        )
                      }
                    >
                      Approve
                    </Button>
                  )}
                  {item.status !== "rejected" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-border"
                      onClick={() =>
                        run(() =>
                          updateReaction(item._id, { status: "rejected" }),
                        )
                      }
                    >
                      Reject
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    shape="icon"
                    className="danger border-border"
                    aria-label="Delete"
                    title="Delete"
                    onClick={() => handleDelete(item)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </>
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <Icon className="text-muted-foreground size-4" />
                <p className="font-medium capitalize">{item.type}</p>
                <StatusBadge status={item.status || "pending"} />
                <span className="text-muted-foreground">
                  {formatTimeAgo(item.created_at)}
                </span>
              </div>
              {item.news?._id && (
                <Link
                  href={`/admin/news-articles/${item.news._id}`}
                  className="line-clamp-2 hover:underline"
                >
                  {item.news.title}
                </Link>
              )}
            </ListRow>
          );
        }}
      />
    </div>
  );
};

export default ReactionsView;
