"use client";

import { useQuery } from "@tanstack/react-query";
import { File, FolderOpen, Video, X } from "lucide-react";
import { useState } from "react";

import FileSelectionModal from "@/components/modals/FileSelectionModal";
import { Button } from "@/components/ui/Button";
import { fetchFile } from "@/services/file.service";
import { formatFileSize } from "@/utils/formatFileSize";

type FileFieldSelectorProps = {
  label: string;
  /** Left out when any kind of file will do. */
  type?: "image" | "video";
  /** The id of the chosen file. */
  value?: string | null;
  onChange: (value: string | null) => void;
};

const FileFieldSelector: React.FC<FileFieldSelectorProps> = ({
  label,
  type,
  value,
  onChange,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["file", value],
    queryFn: () => fetchFile(value!),
    enabled: !!value,
  });
  const file = value ? data?.data : undefined;
  const kind = file?.metadata?.file_type || type;
  const Icon = kind === "video" ? Video : File;

  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      {value ? (
        <div className="flex items-center gap-3 rounded-md border p-2">
          {kind === "image" && file ? (
            <img
              src={file.url}
              alt=""
              className="h-16 w-24 shrink-0 rounded object-cover"
            />
          ) : (
            <span className="bg-muted text-muted-foreground flex h-16 w-24 shrink-0 items-center justify-center rounded">
              <Icon className="size-6" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {file?.name || "Loading…"}
            </p>
            <p className="text-muted-foreground text-xs">
              {formatFileSize(file?.size)}
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="cursor-pointer py-1 text-sm font-medium underline"
            >
              Change
            </button>
          </div>
          <Button
            type="button"
            variant="ghost"
            shape="icon"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={() => onChange(null)}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsModalOpen(true)}
          className="border-input bg-card text-foreground h-11 w-full md:h-10"
        >
          <FolderOpen className="size-4" />
          Choose {type === "video" ? "a video" : type ? "an image" : "a file"}
        </Button>
      )}

      <FileSelectionModal
        isOpen={isModalOpen}
        setIsOpen={setIsModalOpen}
        value={value}
        onChange={onChange}
        type={type}
        title={`Choose ${label.toLowerCase().replace(" *", "")}`}
      />
    </div>
  );
};

export default FileFieldSelector;
