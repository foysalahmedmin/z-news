"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import type { TFile } from "@/types/file.type";
import { formatFileSize } from "@/utils/formatFileSize";
import type { LucideIcon } from "lucide-react";
import { File, FileText, Image, Music, Video } from "lucide-react";
import Link from "next/link";

const FILE_ICONS: Record<string, LucideIcon> = {
  image: Image,
  video: Video,
  audio: Music,
  document: FileText,
  pdf: FileText,
  doc: FileText,
  txt: FileText,
};

type FilesDataTableSectionProps = {
  data?: TFile[];
  isLoading: boolean;
  isError: boolean;
  /** Left out when the person may not do that. */
  onEdit?: (row: TFile) => void;
  onDelete?: (row: TFile) => void;
  state: TState;
};

const FilesDataTableSection: React.FC<FilesDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
  state,
}) => {
  const columns: TColumn<TFile>[] = [
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => {
        const Icon = FILE_ICONS[row.metadata?.file_type || ""] ?? File;

        return (
          <div className="flex items-center gap-3">
            {row.metadata?.file_type === "image" ? (
              <img
                src={row.url}
                alt=""
                loading="lazy"
                className="size-11 shrink-0 rounded object-cover"
              />
            ) : (
              <span className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded">
                <Icon className="size-5" />
              </span>
            )}
            <Link
              href={`/admin/files/${row._id}`}
              className="min-w-0 font-medium break-all whitespace-normal hover:underline md:max-w-sm"
            >
              {row.name}
            </Link>
          </div>
        );
      },
    },
    {
      name: "Type",
      field: "mimetype",
      isSortable: true,
      cell: ({ row }) => (
        <span>
          <span className="capitalize">
            {row.metadata?.file_type || "File"}
          </span>
          {row.metadata?.extension && (
            <span className="text-muted-foreground">
              {" "}
              {row.metadata.extension}
            </span>
          )}
        </span>
      ),
    },
    {
      name: "Size",
      field: "size",
      isSortable: true,
      cell: ({ row }) => formatFileSize(row.size),
    },
    {
      name: "Status",
      field: "status",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      name: "Added by",
      field: "author",
      onPhone: false,
      cell: ({ row }) => row.author?.name || "–",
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

export default FilesDataTableSection;
