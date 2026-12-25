"use client";

import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import useUser from "@/hooks/states/useUser";
import useDebounce from "@/hooks/utils/useDebounce";
import { cn } from "@/lib/utils";
import {
  createFile,
  fetchFiles,
  fetchSelfFiles,
} from "@/services/file.service";
import type { TFile } from "@/types/file.type";
import type { ErrorResponse } from "@/types/response.type";
import { formatFileSize } from "@/utils/formatFileSize";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import type { LucideIcon } from "lucide-react";
import { Check, File, FileText, Music, Upload, Video } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

type FileSelectionModalProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  title: string;
  /** Left out when any kind of file will do. */
  type?: "image" | "video";
  /** The id of the file chosen so far. */
  value?: string | null;
  onChange: (fileId: string) => void;
};

const ICONS: Record<string, LucideIcon> = {
  video: Video,
  audio: Music,
  pdf: FileText,
  doc: FileText,
  txt: FileText,
};

/** Chooses a file from the library, or adds one to it and chooses that. */
const FileSelectionModal: React.FC<FileSelectionModalProps> = ({
  isOpen,
  setIsOpen,
  title,
  type,
  value,
  onChange,
}) => {
  const queryClient = useQueryClient();
  const { user } = useUser();
  // Authors and contributors have a library of their own.
  const seesEveryone = ["super-admin", "admin", "editor"].includes(
    user?.info?.role || "",
  );
  const uploadRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const query = useDebounce(search.trim(), 400);

  const choose = (fileId: string) => {
    onChange(fileId);
    setIsOpen(false);
  };

  const params = {
    page,
    limit,
    sort: "-created_at",
    ...(query && { search: query }),
    ...(type && { file_type: type }),
  };
  const { data, isLoading, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ["files", params],
    queryFn: () => (seesEveryone ? fetchFiles : fetchSelfFiles)(params),
    enabled: isOpen,
    placeholderData: keepPreviousData,
  });
  const files = data?.data || [];

  const { mutate: upload, isPending: isUploading } = useMutation({
    mutationFn: (file: globalThis.File) => {
      const body = new FormData();
      body.append("file", file);
      return createFile(body);
    },
    onSuccess: ({ data: file }) => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      if (file) choose(file._id);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The file could not be uploaded",
      );
    },
  });

  const renderFile = (file: TFile) => {
    const kind = file.metadata?.file_type || "";
    const Icon = ICONS[kind] ?? File;
    const isChosen = file._id === value;

    return (
      <li key={file._id}>
        <button
          type="button"
          aria-pressed={isChosen}
          onClick={() => choose(file._id)}
          className="group focus-visible:ring-accent block w-full cursor-pointer rounded-md text-start outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <span
            className={cn(
              "bg-muted text-muted-foreground relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border",
              isChosen && "border-accent ring-accent ring-1",
            )}
          >
            {kind === "image" ? (
              <img
                src={file.url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-opacity group-hover:opacity-90"
              />
            ) : (
              <Icon className="size-8" />
            )}
            {isChosen && (
              <span className="bg-accent text-accent-foreground absolute end-2 top-2 rounded-full p-1">
                <Check className="size-4" />
              </span>
            )}
          </span>
          <span className="mt-1 line-clamp-2 text-sm break-all group-hover:underline">
            {file.name}
          </span>
          <span className="text-muted-foreground block text-xs">
            {formatFileSize(file.size)}
          </span>
        </button>
      </li>
    );
  };

  return (
    <Modal isOpen={isOpen} setIsOpen={setIsOpen}>
      <ModalBackdrop>
        <ModalContent size="xl" className="flex h-full flex-col">
          <ModalHeader>
            <ModalTitle>{title}</ModalTitle>
            <ModalCloseTrigger />
          </ModalHeader>

          <ModalBody className="flex min-h-0 flex-1 flex-col gap-4 pb-0 md:pb-0">
            <div className="flex gap-3">
              <FormControl
                type="search"
                aria-label="Search files"
                placeholder="Search by name"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                // The picker sits inside forms: Enter only searches.
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              />
              <input
                ref={uploadRef}
                type="file"
                hidden
                accept={type && `${type}/*`}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) upload(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="h-11 shrink-0 md:h-10"
                isLoading={isUploading}
                onClick={() => uploadRef.current?.click()}
              >
                <Upload className="size-4" />
                {isUploading ? "Uploading…" : "Upload"}
              </Button>
            </div>

            <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-4">
              {isError ? (
                <div role="alert" className="space-y-4 py-12 text-center">
                  <p className="text-muted-foreground text-sm">
                    The files could not be loaded.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => refetch()}
                  >
                    Try again
                  </Button>
                </div>
              ) : isLoading ? (
                <p className="text-muted-foreground py-12 text-center text-sm">
                  Loading files…
                </p>
              ) : files.length ? (
                <ul
                  className={cn(
                    "grid grid-cols-2 gap-x-3 gap-y-4 pt-1 transition-opacity sm:grid-cols-3 md:grid-cols-4",
                    isPlaceholderData && "opacity-60",
                  )}
                >
                  {files.map(renderFile)}
                </ul>
              ) : (
                <p className="text-muted-foreground py-12 text-center text-sm">
                  {query
                    ? `No file matches “${query}”.`
                    : "No files yet. Upload the first one."}
                </p>
              )}
            </div>
          </ModalBody>

          <div className="border-t px-4 py-3 empty:hidden md:px-6">
            <Pagination
              total={data?.meta?.total || 0}
              page={page}
              setPage={setPage}
              limit={limit}
              setLimit={setLimit}
              options={[20, 40, 100]}
            />
          </div>
        </ModalContent>
      </ModalBackdrop>
    </Modal>
  );
};

export default FileSelectionModal;
