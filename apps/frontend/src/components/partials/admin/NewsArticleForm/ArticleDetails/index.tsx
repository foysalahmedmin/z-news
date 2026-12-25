"use client";

import type React from "react";
import { useFormContext } from "react-hook-form";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { toSlug } from "@/utils/toSlug";
import type { NewsFormData } from "../schema";
import FileFieldSelector from "../../FileFieldSelector";

// The time keeps two articles with the same title apart.
const generateSlug = (title: string) =>
  title.trim() && `${toSlug(title)}-${Date.now().toString(36)}`;

const ArticleDetails = () => {
  const {
    register,
    watch,
    setValue,
    formState: { errors, defaultValues },
  } = useFormContext<NewsFormData>();

  // A saved article keeps its address when the title changes: links to it
  // are already out there.
  const isSaved = !!defaultValues?.slug;

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Article details</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2 md:gap-6">
        <div className="min-w-0 space-y-4">
          <div>
            <FormControlLabel htmlFor="sub_title">Sub head</FormControlLabel>
            <FormControl
              id="sub_title"
              placeholder="Short line above the title"
              {...register("sub_title")}
            />
          </div>

          <div>
            <FormControlLabel htmlFor="title">Title *</FormControlLabel>
            <FormControl
              id="title"
              aria-invalid={!!errors.title}
              {...register("title", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  if (!isSaved) setValue("slug", generateSlug(e.target.value));
                },
              })}
            />
            {errors.title && (
              <FormControlError>{errors.title.message}</FormControlError>
            )}
          </div>

          <div>
            <FormControlLabel htmlFor="slug">Slug *</FormControlLabel>
            <FormControl
              id="slug"
              aria-invalid={!!errors.slug}
              {...register("slug")}
            />
            {errors.slug && (
              <FormControlError>{errors.slug.message}</FormControlError>
            )}
          </div>

          <div>
            <FormControlLabel htmlFor="description">
              Description
            </FormControlLabel>
            <FormControl
              as="textarea"
              id="description"
              className="min-h-28 md:min-h-24"
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            {errors.description && (
              <FormControlError>{errors.description.message}</FormControlError>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <FileFieldSelector
            label="Thumbnail"
            type="image"
            value={watch("thumbnail")}
            onChange={(value) =>
              setValue("thumbnail", value, { shouldDirty: true })
            }
          />
          <FileFieldSelector
            label="Video"
            type="video"
            value={watch("video")}
            onChange={(value) =>
              setValue("video", value, { shouldDirty: true })
            }
          />
          <div>
            <FormControlLabel htmlFor="youtube">YouTube link</FormControlLabel>
            <FormControl
              id="youtube"
              inputMode="url"
              placeholder="https://www.youtube.com/watch?v=…"
              {...register("youtube")}
            />
          </div>
          <div>
            <FormControlLabel htmlFor="writer">Writer</FormControlLabel>
            <FormControl
              id="writer"
              placeholder="Name shown as the byline"
              {...register("writer")}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ArticleDetails;
