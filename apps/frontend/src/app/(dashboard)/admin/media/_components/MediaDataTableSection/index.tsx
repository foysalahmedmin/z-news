"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import type { TMedia } from "@/types/media.type";
import type { LucideIcon } from "lucide-react";
import { File, FileText, Image, Music, Video } from "lucide-react";

const FILE_ICONS: Record<string, LucideIcon> = {
  image: Image,
  video: Video,
  audio: Music,
  document: FileText,
};

type MediaDataTableSectionProps = {
  data?: TMedia[];
  isLoading: boolean;
  isError: boolean;
  /** Left out when the person may not do that. */
  onEdit?: (row: TMedia) => void;
  onDelete?: (row: TMedia) => void;
  state: TState;
};

const MediaDataTableSection: React.FC<MediaDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
  state,
}) => {
  const columns: TColumn<TMedia>[] = [
    {
      name: "Title",
      field: "title",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => {
        const Icon = FILE_ICONS[row.type || ""] ?? File;

        return (
          <div className="flex items-center gap-3">
            {row.type === "image" ? (
              <img
                src={row.thumbnail_url || row.url}
                alt=""
                loading="lazy"
                className="size-11 shrink-0 rounded object-cover"
              />
            ) : (
              <span className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded">
                <Icon className="size-5" />
              </span>
            )}
            <div className="min-w-0">
              <p className="font-medium whitespace-normal md:max-w-sm">
                {row.title}
              </p>
              {!!row.tags?.length && (
                <p className="text-muted-foreground truncate text-xs">
                  {row.tags.join(", ")}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      name: "Type",
      field: "type",
      isSortable: true,
      cell: ({ row }) => <span className="capitalize">{row.type}</span>,
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      name: "Added by",
      field: "uploaded_by",
      cell: ({ row }) =>
        (typeof row.uploaded_by === "string"
          ? row.uploaded_by
          : row.uploaded_by?.name) || "–",
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions
          onEdit={onEdit && (() => onEdit(row))}
          onDelete={onDelete && (() => onDelete(row))}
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

export default MediaDataTableSection;
