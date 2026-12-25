"use client";

import FileFieldSelector from "@/components/partials/admin/FileFieldSelector";
import FormActions from "@/components/partials/admin/FormActions";
import {
  FormControl,
  FormControlHelper,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { fetchFile } from "@/services/file.service";
import { createMedia, updateMedia } from "@/services/media.service";
import type { TMedia, TMediaStatus, TMediaType } from "@/types/media.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type MediaFormValues = {
  title: string;
  description: string;
  alt_text: string;
  thumbnail_url: string;
  tags: string;
  status: TMediaStatus;
};

type MediaFormProps = {
  /** The item to edit; left out when adding one. */
  media?: TMedia;
};

const MEDIA_TYPES: Record<string, TMediaType> = {
  image: "image",
  video: "video",
  audio: "audio",
};

const MediaForm: React.FC<MediaFormProps> = ({ media }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [fileId, setFileId] = useState<string | null>(null);

  const { register, handleSubmit } = useForm<MediaFormValues>({
    defaultValues: {
      title: media?.title || "",
      description: media?.description || "",
      alt_text: media?.alt_text || "",
      thumbnail_url: media?.thumbnail_url || "",
      tags: (media?.tags || []).join(", "),
      status: media?.status || "active",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async ({ status, ...values }: MediaFormValues) => {
      const payload = {
        ...values,
        tags: values.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      };
      if (media) return updateMedia(media._id, { ...payload, status });

      // The item takes its address and its kind from the file.
      const { data: file } = await fetchFile(fileId!);
      return createMedia({
        ...payload,
        file: fileId!,
        url: file!.url,
        type: MEDIA_TYPES[file!.metadata?.file_type || ""] ?? "document",
      });
    },
    onSuccess: () => {
      toast.success(media ? "Media saved" : "Media added");
      queryClient.invalidateQueries({ queryKey: ["media"] });
      router.push("/admin/media");
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The media could not be saved",
      );
    },
  });

  const onSubmit = (values: MediaFormValues) => {
    if (!media && !fileId) {
      toast.error("Choose a file first");
      return;
    }
    mutate(values);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {!media && (
        <FileFieldSelector label="File *" value={fileId} onChange={setFileId} />
      )}

      <div>
        <FormControlLabel htmlFor="title">Title *</FormControlLabel>
        <FormControl id="title" required {...register("title")} />
      </div>

      <div>
        <FormControlLabel htmlFor="alt_text">Alt text</FormControlLabel>
        <FormControl id="alt_text" {...register("alt_text")} />
        <FormControlHelper>
          What the picture shows, for readers who cannot see it.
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

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <FormControlLabel htmlFor="tags">Tags</FormControlLabel>
          <FormControl
            id="tags"
            placeholder="flood, dhaka, 2026"
            {...register("tags")}
          />
          <FormControlHelper>Separate them with commas.</FormControlHelper>
        </div>
        <div>
          <FormControlLabel htmlFor="thumbnail_url">
            Thumbnail link
          </FormControlLabel>
          <FormControl
            id="thumbnail_url"
            type="url"
            placeholder="https://…"
            {...register("thumbnail_url")}
          />
          <FormControlHelper>
            For videos and documents. Pictures show themselves.
          </FormControlHelper>
        </div>
      </div>

      {media && (
        <div className="md:w-1/2 md:pe-2">
          <FormControlLabel htmlFor="status">Status</FormControlLabel>
          <FormControl as="select" id="status" {...register("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </FormControl>
        </div>
      )}

      <FormActions
        label={media ? "Save changes" : "Add media"}
        cancelUrl="/admin/media"
        isPending={isPending}
      />
    </form>
  );
};

export default MediaForm;
