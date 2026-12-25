"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import ListCard, { ListRow } from "@/components/partials/admin/ListCard";
import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteAiSourcePermanent,
  fetchAiSources,
  restoreAiSource,
} from "@/services/admin-ai-automation.service";
import {
  deleteCategoryPermanent,
  fetchCategories,
  restoreCategory,
} from "@/services/admin-category.service";
import {
  deleteCommentPermanent,
  fetchComments,
  restoreComment,
} from "@/services/admin-comment.service";
import {
  deleteEventPermanent,
  fetchEvents,
  restoreEvent,
} from "@/services/admin-event.service";
import {
  deleteNewsPermanent,
  fetchBulkNews,
  restoreNews,
} from "@/services/admin-news.service";
import {
  deleteUserPermanent,
  fetchUsers,
  restoreUser,
} from "@/services/admin-user.service";
import {
  deleteFilePermanent,
  fetchFiles,
  restoreFile,
} from "@/services/file.service";
import type { TAiSource } from "@/types/admin-ai-automation.type";
import type { TCategory } from "@/types/admin-category.type";
import type { TComment } from "@/types/admin-comment.type";
import type { TEvent } from "@/types/admin-event.type";
import type { TNews } from "@/types/admin-news.type";
import type { TUser } from "@/types/admin-user.type";
import type { TFile } from "@/types/file.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

type TDeletedItem = { _id: string; title: string; detail?: string };

type TBinTab = {
  fetch: (query: { page: number; limit: number; is_deleted: true }) => Promise<{
    data?: unknown;
    meta?: { total?: number };
  }>;
  restore: (id: string) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  toItem: (record: never) => TDeletedItem;
};

const TABS = [
  ["news", "News"],
  ["categories", "Categories"],
  ["events", "Events"],
  ["comments", "Comments"],
  ["files", "Files"],
  ["users", "Users"],
  ["sources", "Sources"],
] as const;

type TTab = (typeof TABS)[number][0];

const BINS: Record<TTab, TBinTab> = {
  news: {
    fetch: fetchBulkNews,
    restore: restoreNews,
    remove: deleteNewsPermanent,
    toItem: (news: TNews) => ({
      _id: news._id,
      title: news.title,
      detail: news.description,
    }),
  },
  categories: {
    fetch: fetchCategories,
    restore: restoreCategory,
    remove: deleteCategoryPermanent,
    toItem: (category: TCategory) => ({
      _id: category._id,
      title: category.name,
      detail: category.description || category.slug,
    }),
  },
  events: {
    fetch: fetchEvents,
    restore: restoreEvent,
    remove: deleteEventPermanent,
    toItem: (event: TEvent) => ({
      _id: event._id,
      title: event.name,
      detail: event.description || event.slug,
    }),
  },
  comments: {
    fetch: fetchComments,
    restore: restoreComment,
    remove: deleteCommentPermanent,
    toItem: (comment: TComment) => ({
      _id: comment._id,
      title: comment.content,
      detail: [comment.name, comment.news?.title].filter(Boolean).join(", "),
    }),
  },
  files: {
    fetch: fetchFiles,
    restore: restoreFile,
    remove: deleteFilePermanent,
    toItem: (file: TFile) => ({
      _id: file._id,
      title: file.name || file.originalname,
      detail: file.mimetype,
    }),
  },
  users: {
    fetch: fetchUsers,
    restore: restoreUser,
    remove: deleteUserPermanent,
    toItem: (user: TUser) => ({
      _id: user._id,
      title: user.name,
      detail: `${user.email}, ${user.role}`,
    }),
  },
  sources: {
    fetch: fetchAiSources,
    restore: restoreAiSource,
    remove: deleteAiSourcePermanent,
    toItem: (source: TAiSource) => ({
      _id: source._id,
      title: source.name,
      detail: source.host,
    }),
  },
};

const BinView: React.FC = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const [tab, setTab] = useState<TTab>("news");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const bin = BINS[tab];

  const { data, isLoading, isError } = useQuery({
    queryKey: ["bin", tab, { page, limit }],
    queryFn: () => bin.fetch({ page, limit, is_deleted: true }),
  });

  const { mutate: run } = useMutation({
    mutationFn: ({
      action,
    }: {
      action: () => Promise<unknown>;
      done: string;
    }) => action(),
    onSuccess: (_, { done }) => {
      toast.success(done);
      // A restored record is back in its own list too.
      return queryClient.invalidateQueries();
    },
    onError: (error: AxiosError<ErrorResponse>) =>
      toast.error(
        error.response?.data?.message || "That did not work. Try again.",
      ),
  });

  const handleRemove = async (item: TDeletedItem) => {
    const ok = await confirm({
      title: "Delete for good",
      message: `"${item.title}" will be gone for good. This cannot be undone.`,
      confirmText: "Delete for good",
      cancelText: "Cancel",
    });
    if (ok) run({ action: () => bin.remove(item._id), done: "Deleted" });
  };

  return (
    <div className="space-y-6">
      <PageHeader />

      <ListCard
        header={
          <FilterTabs
            label="Deleted records to show"
            options={TABS}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
        }
        items={(data?.data as never[] | undefined)?.map(bin.toItem)}
        isLoading={isLoading}
        isError={isError}
        empty={`No deleted ${tab}.`}
        paging={{
          total: Number(data?.meta?.total || 0),
          page,
          limit,
          setPage,
          setLimit,
        }}
        renderItem={(item) => (
          <ListRow
            key={item._id}
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-border"
                  onClick={() =>
                    run({
                      action: () => bin.restore(item._id),
                      done: "Restored",
                    })
                  }
                >
                  <RotateCcw className="size-4" />
                  Restore
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="danger border-border"
                  onClick={() => handleRemove(item)}
                >
                  <Trash2 className="size-4" />
                  Delete for good
                </Button>
              </>
            }
          >
            <p className="line-clamp-2 font-medium break-words">{item.title}</p>
            {item.detail && (
              <p className="text-muted-foreground line-clamp-2 break-words">
                {item.detail}
              </p>
            )}
          </ListRow>
        )}
      />
    </div>
  );
};

export default BinView;
