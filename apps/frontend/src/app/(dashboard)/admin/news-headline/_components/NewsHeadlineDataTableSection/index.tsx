"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import type { TNewsHeadline } from "@/types/admin-news-headline.type";
import { formatDateEn } from "@/utils/formatDate";

type NewsHeadlineDataTableSectionProps = {
  data?: TNewsHeadline[];
  isLoading: boolean;
  isError: boolean;
  onEdit: (row: TNewsHeadline) => void;
  onDelete: (row: TNewsHeadline) => void;
  state: TState;
};

const NewsHeadlineDataTableSection: React.FC<
  NewsHeadlineDataTableSectionProps
> = ({ data = [], isLoading, isError, onEdit, onDelete, state }) => {
  const columns: TColumn<TNewsHeadline>[] = [
    {
      name: "News",
      field: "news",
      isSearchable: true,
      cell: ({ row }) => {
        const { news } = row;
        return (
          <p className="font-medium whitespace-normal md:max-w-md">
            {(typeof news === "string" ? news : news?.title) || "–"}
          </p>
        );
      },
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
        <RowActions onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
      ),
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

export default NewsHeadlineDataTableSection;
