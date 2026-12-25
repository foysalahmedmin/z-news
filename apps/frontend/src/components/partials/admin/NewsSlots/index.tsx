"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import type { TColumn } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteNewsBreak,
  deleteSelfNewsBreak,
  fetchNewsBreaks,
  fetchSelfNewsBreaks,
} from "@/services/admin-news-break.service";
import {
  deleteNewsHeadline,
  deleteSelfNewsHeadline,
  fetchNewsHeadlines,
  fetchSelfNewsHeadlines,
} from "@/services/admin-news-headline.service";
import type { TNewsHeadline } from "@/types/admin-news-headline.type";
import type { ErrorResponse } from "@/types/response.type";
import { formatDateEn } from "@/utils/formatDate";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import NewsSlotModal from "./NewsSlotModal";

const KINDS = {
  headline: {
    title: "News Headlines",
    name: "headline",
    queryKey: "news-headlines",
    fetch: fetchNewsHeadlines,
    remove: deleteNewsHeadline,
    fetchOwn: fetchSelfNewsHeadlines,
    removeOwn: deleteSelfNewsHeadline,
  },
  break: {
    title: "News Break",
    name: "breaking news",
    queryKey: "news-breaks",
    fetch: fetchNewsBreaks,
    remove: deleteNewsBreak,
    fetchOwn: fetchSelfNewsBreaks,
    removeOwn: deleteSelfNewsBreak,
  },
};

const titleOf = ({ news }: TNewsHeadline) =>
  (typeof news === "string" ? news : news?.title) ||
  "Article in the recycle bin";

/**
 * The articles shown among the headlines, or as breaking news. An author sees
 * the entries of their own articles.
 */
const NewsSlots: React.FC<{ kind: keyof typeof KINDS }> = ({ kind }) => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { role, isEditorial } = useRole();
  const { title, name, queryKey, fetch, remove, fetchOwn, removeOwn } =
    KINDS[kind];

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-published_at");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<TNewsHeadline>();

  const openForm = (entry?: TNewsHeadline) => {
    setEditing(entry);
    setIsFormOpen(true);
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: [queryKey, { sort, search, page, limit }],
    queryFn: () =>
      (isEditorial ? fetch : fetchOwn)({
        page,
        limit,
        sort: sort || "-published_at",
        ...(search && { search }),
      }),
    enabled: !!role,
    placeholderData: keepPreviousData,
  });

  const { mutate: removeEntry } = useMutation({
    mutationFn: isEditorial ? remove : removeOwn,
    onSuccess: () => {
      toast.success(`Removed from the ${name}`);
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "That could not be removed");
    },
  });

  const handleDelete = async (entry: TNewsHeadline) => {
    const ok = await confirm({
      title: `Remove from the ${name}`,
      message: `“${titleOf(entry)}” will no longer be shown there. The article itself stays.`,
      confirmText: "Remove",
      cancelText: "Cancel",
    });
    if (ok) removeEntry(entry._id);
  };

  const columns: TColumn<TNewsHeadline>[] = [
    {
      name: "News",
      field: "news",
      isSearchable: true,
      cell: ({ row }) => (
        <p className="font-medium whitespace-normal md:max-w-md">
          {titleOf(row)}
        </p>
      ),
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      name: "Published",
      field: "published_at",
      isSortable: true,
      cell: ({ row }) => formatDateEn(row.published_at, true),
    },
    {
      name: "Expires",
      field: "expired_at",
      isSortable: true,
      cell: ({ row }) => formatDateEn(row.expired_at, true),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions
          onEdit={() => openForm(row)}
          onDelete={() => handleDelete(row)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        name={title}
        slot={
          <Button onClick={() => openForm()}>
            <Plus className="size-4" /> Add {name}
          </Button>
        }
      />
      <Card>
        <CardContent>
          <DataTable
            status={isLoading ? "loading" : isError ? "error" : "success"}
            columns={columns}
            data={data?.data || []}
            config={{
              isSearchProcessed: true,
              isSortProcessed: true,
              isPaginationProcessed: true,
            }}
            state={{
              total: data?.meta?.total || 0,
              page,
              setPage,
              limit,
              setLimit,
              search,
              setSearch,
              sort,
              setSort,
            }}
          />
        </CardContent>
      </Card>
      <NewsSlotModal
        kind={kind}
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        entry={editing}
      />
    </div>
  );
};

export default NewsSlots;
