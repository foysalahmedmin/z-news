"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import type { TNotification } from "@/types/admin-notification.type";
import { formatDateEn } from "@/utils/formatDate";

type NotificationsDataTableSectionProps = {
  data?: TNotification[];
  isLoading: boolean;
  isError: boolean;
  onDelete: (row: TNotification) => void;
  state: TState;
};

const NotificationsDataTableSection: React.FC<
  NotificationsDataTableSectionProps
> = ({ data = [], isLoading, isError, onDelete, state }) => {
  const columns: TColumn<TNotification>[] = [
    {
      name: "Title",
      field: "title",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <p className="font-medium whitespace-normal md:max-w-sm">{row.title}</p>
      ),
    },
    {
      name: "Type",
      field: "type",
      isSortable: true,
      cell: ({ row }) => (
        <span className="inline-block first-letter:uppercase">
          {row.type?.replace(/-/g, " ") || "–"}
        </span>
      ),
    },
    {
      name: "Priority",
      field: "priority",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.priority || "medium"} />,
    },
    {
      name: "Channels",
      field: "channels",
      cell: ({ row }) => row.channels?.join(", ") || "–",
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status || "active"} />,
    },
    {
      name: "Sent",
      field: "created_at",
      isSortable: true,
      cell: ({ row }) => formatDateEn(row.created_at, true),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => <RowActions onDelete={() => onDelete(row)} />,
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

export default NotificationsDataTableSection;
