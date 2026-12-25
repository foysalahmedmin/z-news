"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import Icon from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import type { TCategory } from "@/types/admin-category.type";
import Link from "next/link";

type CategoriesDataTableSectionProps = {
  data?: TCategory[];
  isLoading: boolean;
  isError: boolean;
  onEdit: (row: TCategory) => void;
  onDelete: (row: TCategory) => void;
  onToggleFeatured: (row: TCategory) => void;
  slot?: React.ReactNode;
  /** Without it the table searches, sorts and pages by itself. */
  state?: TState;
};

const CategoriesDataTableSection: React.FC<CategoriesDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
  onToggleFeatured,
  slot,
  state,
}) => {
  const columns: TColumn<TCategory>[] = [
    { name: "Order", field: "sequence", isSortable: true },
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
            <Icon name={row.icon || "blocks"} className="size-5" />
          </span>
          <div className="min-w-0">
            <Link
              href={`/admin/categories/${row._id}`}
              className="font-medium hover:underline"
            >
              {row.name}
            </Link>
            <p className="text-muted-foreground truncate text-xs">{row.slug}</p>
          </div>
        </div>
      ),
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
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      name: "Featured",
      field: "is_featured",
      isSortable: true,
      cell: ({ row }) => (
        <Switch
          aria-label={`Featured: ${row.name}`}
          disabled={isLoading}
          onChange={() => onToggleFeatured(row)}
          checked={!!row.is_featured}
        />
      ),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions
          siteUrl={`/category/${row.slug}`}

          onEdit={() => onEdit(row)}
          onDelete={() => onDelete(row)}
        />
      ),
    },
  ];

  return (
    <DataTable
      status={isLoading ? "loading" : isError ? "error" : "success"}
      columns={columns}
      data={data}
      slot={slot}
      config={{
        isSearchProcessed: !!state,
        isSortProcessed: !!state,
        isPaginationProcessed: !!state,
      }}
      state={state}
    />
  );
};

export default CategoriesDataTableSection;
