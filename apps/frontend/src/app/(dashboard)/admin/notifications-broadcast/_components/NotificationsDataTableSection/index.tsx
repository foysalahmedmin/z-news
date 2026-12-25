"use client";

import RowActions from "@/components/partials/admin/RowActions";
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
      name: "Message",
      field: "title",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <div className="whitespace-normal md:max-w-xl">
          <p className="font-medium">{row.title}</p>
          <p className="text-muted-foreground line-clamp-2 text-sm">
            {row.message}
          </p>
        </div>
      ),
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
