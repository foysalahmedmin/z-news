"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import { Switch } from "@/components/ui/Switch";
import useUser from "@/hooks/states/useUser";
import type { TNews } from "@/types/admin-news.type";
import { formatDateEn } from "@/utils/formatDate";
import { getThumbnail } from "@/utils/getThumbnail";
import Link from "next/link";

type NewsTableProps = {
  data?: TNews[];
  isLoading: boolean;
  isError: boolean;
  onDelete: (row: TNews) => void;
  onToggleFeatured: (row: TNews) => void;
  state: TState;
};

const NewsTable: React.FC<NewsTableProps> = ({
  data = [],
  isLoading,
  isError,
  onDelete,
  onToggleFeatured,
  state,
}) => {
  const { user } = useUser();
  const role = user?.info?.role || "";
  const isAdmin = ["super-admin", "admin"].includes(role);
  const isOwn = (row: TNews) => row.author?._id === user?.info?._id;

  const columns: TColumn<TNews>[] = [
    {
      name: "News",
      field: "title",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <div className="flex items-start gap-3 md:max-w-md md:items-center">
          <img
            className="h-14 w-20 shrink-0 rounded object-cover"
            src={getThumbnail(row.thumbnail?.url, row.youtube)}
            alt=""
            loading="lazy"
          />
          <div className="min-w-0 space-y-1">
            <Link
              href={`/admin/news-articles/${row._id}`}
              className="line-clamp-2 leading-snug font-medium whitespace-normal hover:underline"
            >
              {row.title}
            </Link>
            <p className="text-muted-foreground truncate text-xs">
              {[row.category?.name, row.author?.name]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
      ),
    },
    {
      name: "Published",
      field: "published_at",
      isSortable: true,
      cell: ({ row }) => formatDateEn(row.published_at),
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      name: "Layout",
      field: "layout",
      isSortable: true,
      onPhone: false,
      cell: ({ row }) => (
        <span className="capitalize">{row.layout || "–"}</span>
      ),
    },
    {
      name: "Featured",
      field: "is_featured",
      isSortable: true,
      cell: ({ row }) => (
        <Switch
          aria-label={`Featured: ${row.title}`}
          disabled={isLoading}
          onChange={() => onToggleFeatured(row)}
          checked={!!row.is_featured}
        />
      ),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => {
        const canEdit =
          isAdmin || role === "editor" || (role === "author" && isOwn(row));

        return (
          <RowActions
            siteUrl={
              row.status === "published" ? `/news/${row.slug}` : undefined
            }

            editUrl={
              canEdit ? `/admin/news-articles/edit/${row._id}` : undefined
            }
            onDelete={
              isAdmin || (role === "author" && isOwn(row))
                ? () => onDelete(row)
                : undefined
            }
          />
        );
      },
    },
  ];

  return (
    <DataTable
      status={isLoading ? "loading" : isError ? "error" : "success"}
      columns={columns}
      data={data}
      config={{
        isSearchProcessed: true,
        isSortProcessed: true,
        isPaginationProcessed: true,
      }}
      state={state}
    />
  );
};

export default NewsTable;
