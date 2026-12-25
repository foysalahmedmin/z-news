"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import Icon from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import type { TEvent } from "@/types/admin-event.type";

type EventsDataTableSectionProps = {
  data?: TEvent[];
  isLoading: boolean;
  isError: boolean;
  onEdit: (row: TEvent) => void;
  onDelete: (row: TEvent) => void;
  onToggleFeatured: (row: TEvent) => void;
  state: TState;
};

const EventsDataTableSection: React.FC<EventsDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
  onToggleFeatured,
  state,
}) => {
  const columns: TColumn<TEvent>[] = [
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
            <p className="font-medium">{row.name}</p>
            <p className="text-muted-foreground truncate text-xs">{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      name: "Layout",
      field: "layout",
      isSortable: true,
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
          siteUrl={row.status === "active" ? `/event/${row.slug}` : undefined}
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
      config={{
        isSearchProcessed: true,
        isSortProcessed: true,
        isPaginationProcessed: true,
      }}
      state={state}
    />
  );
};

export default EventsDataTableSection;
