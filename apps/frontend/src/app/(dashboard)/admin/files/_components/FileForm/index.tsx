"use client";

import FormActions from "@/components/partials/admin/FormActions";
import {
  FormControl,
  FormControlHelper,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { createFile, updateFile } from "@/services/file.service";
import type { TFile, TFileStatus } from "@/types/file.type";
import type { ErrorResponse } from "@/types/response.type";
import { formatFileSize } from "@/utils/formatFileSize";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { FileCheck, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type FileFormValues = {
  name: string;
  category: string;
  caption: string;
  description: string;
  status: TFileStatus;
};

type FileFormProps = {
  /** The file to edit; left out when adding one. */
  file?: TFile;
};

const FileForm: React.FC<FileFormProps> = ({ file }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [upload, setUpload] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const { register, handleSubmit, getValues, setValue } =
    useForm<FileFormValues>({
      defaultValues: {
        name: file?.name || "",
        category: file?.category || "",
        caption: file?.caption || "",
        description: file?.description || "",
        status: file?.status || "active",
      },
    });

  const { mutate, isPending } = useMutation({
    mutationFn: (values: FileFormValues) => {
      if (file) return updateFile(file._id, values);

      const body = new FormData();
      body.append("file", upload!);
      Object.entries(values).forEach(
        ([key, value]) => value && body.append(key, value),
      );
      return createFile(body);
    },
    onSuccess: () => {
      toast.success(file ? "File saved" : "File uploaded");
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["file", file?._id] });
      router.push(file ? `/admin/files/${file._id}` : "/admin/files");
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The file could not be saved",
      );
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setUpload(picked);
    setPreview(
      picked.type.startsWith("image/") ? URL.createObjectURL(picked) : null,
    );
    if (!getValues("name")) {
      setValue("name", picked.name.replace(/\.[^.]+$/, ""));
    }
  };

  return (
    <form
      onSubmit={handleSubmit((values) => mutate(values))}
      className="space-y-4"
    >
      {!file && (
        <div>
          <FormControlLabel htmlFor="file">File *</FormControlLabel>
          {/* The input covers the box, so dropping a file on it works too. */}
          <div className="border-input hover:border-foreground has-focus-visible:ring-ring relative flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center text-sm transition-colors has-focus-visible:ring-2">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local blob: URL
              <img
                src={preview}
                alt=""
                className="max-h-48 rounded object-contain"
              />
            ) : upload ? (
              <FileCheck className="text-muted-foreground size-8" />
            ) : (
              <Upload className="text-muted-foreground size-8" />
            )}
            {upload ? (
              <p className="break-all">
                <span className="font-medium">{upload.name}</span>{" "}
                <span className="text-muted-foreground">
                  {formatFileSize(upload.size)}
                </span>
              </p>
            ) : (
              <p className="text-muted-foreground">
                Choose a file or drop it here
              </p>
            )}
            <input
              id="file"
              type="file"
              required
              onChange={handleFileChange}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <FormControlLabel htmlFor="name">
            {file ? "Name *" : "Name"}
          </FormControlLabel>
          <FormControl id="name" required={!!file} {...register("name")} />
        </div>
        <div>
          <FormControlLabel htmlFor="category">Category</FormControlLabel>
          <FormControl
            id="category"
            placeholder="news, sports…"
            {...register("category")}
          />
        </div>
      </div>

      <div>
        <FormControlLabel htmlFor="caption">Caption</FormControlLabel>
        <FormControl id="caption" maxLength={500} {...register("caption")} />
        <FormControlHelper>
          Shown under the picture, with the credit.
        </FormControlHelper>
      </div>

      <div>
        <FormControlLabel htmlFor="description">Description</FormControlLabel>
        <FormControl
          as="textarea"
          id="description"
          maxLength={500}
          {...register("description")}
        />
      </div>

      <div className="md:w-1/2 md:pe-2">
        <FormControlLabel htmlFor="status">Status</FormControlLabel>
        <FormControl as="select" id="status" {...register("status")}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </FormControl>
      </div>

      <FormActions
        label={file ? "Save changes" : "Upload file"}
        cancelUrl={file ? `/admin/files/${file._id}` : "/admin/files"}
        isPending={isPending}
      />
    </form>
  );
};

export default FileForm;
