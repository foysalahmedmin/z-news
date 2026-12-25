"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import ListCard from "@/components/partials/admin/ListCard";
import PageHeader from "@/components/partials/admin/PageHeader";
import { FormControl } from "@/components/ui/FormControl";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteComment,
  fetchComments,
  fetchFlaggedComments,
  moderateComment,
  pinComment,
  unpinComment,
} from "@/services/admin-comment.service";
import type { TComment } from "@/types/admin-comment.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { toast } from "react-toastify";
import CommentHistoryModal from "./CommentHistoryModal";
import CommentItem from "./CommentItem";
import RejectCommentModal from "./RejectCommentModal";

// All but "reported" are the comment's own status. "reported" counts the
// readers' reports, whatever the status is.
const FILTERS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["flagged", "Flagged"],
  ["reported", "Reported"],
] as const;

type TFilter = (typeof FILTERS)[number][0];

const CommentsView: React.FC = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState<TFilter>("all");
  const [minFlags, setMinFlags] = useState(3);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<TComment | null>(null);

  const isReported = filter === "reported";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["comments", isReported ? { minFlags } : { page, limit, filter }],
    queryFn: () =>
      isReported
        ? fetchFlaggedComments({ min_flags: minFlags })
        : fetchComments({
            page,
            limit,
            ...(filter !== "all" && { status: filter }),
          }),
  });

  const { mutate: run } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comments"] }),
    onError: (error: AxiosError<ErrorResponse>) =>
      toast.error(
        error.response?.data?.message || "That did not work. Try again.",
      ),
  });

  const handleDelete = async (item: TComment) => {
    const ok = await confirm({
      title: "Delete comment",
      message: `The comment by ${item.name} will be moved to the recycle bin.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) run(() => deleteComment(item._id));
  };

  return (
    <div className="space-y-6">
      <PageHeader />

      <ListCard
        header={
          <>
            <FilterTabs
              label="Comments to show"
              options={FILTERS}
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setPage(1);
              }}
            />
            {isReported && (
              <label className="flex items-center gap-3 text-sm">
                Reported at least
                <FormControl
                  as="select"
                  className="w-24"
                  value={minFlags}
                  onChange={(e) => setMinFlags(Number(e.target.value))}
                >
                  {[2, 3, 5, 10, 20].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </FormControl>
                times
              </label>
            )}
          </>
        }
        items={data?.data as TComment[] | undefined}
        isLoading={isLoading}
        isError={isError}
        empty={
          isReported
            ? `No comment has ${minFlags} or more reports.`
            : "No comments here."
        }
        paging={
          isReported
            ? undefined
            : {
                total: Number(data?.meta?.total || 0),
                page,
                limit,
                setPage,
                setLimit,
              }
        }
        renderItem={(item) => (
          <CommentItem
            key={item._id}
            item={item}
            onApprove={() =>
              run(() => moderateComment(item._id, { status: "approved" }))
            }
            onReject={() =>
              isReported
                ? setRejecting(item)
                : run(() => moderateComment(item._id, { status: "rejected" }))
            }
            onDelete={() => handleDelete(item)}
            onHistory={() => setHistoryId(item._id)}
            onPin={() =>
              run(() =>
                item.is_pinned ? unpinComment(item._id) : pinComment(item._id),
              )
            }
          />
        )}
      />

      <CommentHistoryModal
        commentId={historyId}
        onClose={() => setHistoryId(null)}
      />
      <RejectCommentModal
        isOpen={!!rejecting}
        onClose={() => setRejecting(null)}
        onReject={(reason) =>
          rejecting &&
          run(() =>
            moderateComment(rejecting._id, { status: "rejected", reason }),
          )
        }
      />
    </div>
  );
};

export default CommentsView;
