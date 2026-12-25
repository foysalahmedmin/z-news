"use client";

import CheckField from "@/components/partials/admin/CheckField";
import FormField from "@/components/partials/admin/FormField";
import FormModal from "@/components/partials/admin/FormModal";
import IconField from "@/components/partials/admin/IconField";
import { FormControl } from "@/components/ui/FormControl";
import {
  createCategory,
  updateCategory,
} from "@/services/admin-category.service";
import type {
  TCategory,
  TCategoryCreatePayload,
} from "@/types/admin-category.type";
import type { ErrorResponse } from "@/types/response.type";
import { toSlug } from "@/utils/toSlug";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type CategoryModalProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** The category to edit; left out when adding one. */
  category?: TCategory;
  /** The category a new one goes under. */
  parent?: string;
  /** The place of a new one in the list. */
  sequence?: number;
};

const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  setIsOpen,
  category,
  parent,
  sequence = 1,
}) => {
  const queryClient = useQueryClient();
  const kind = parent ? "subcategory" : "category";

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TCategoryCreatePayload>();

  useEffect(() => {
    if (!isOpen) return;
    reset({
      icon: category ? category.icon || "" : "blocks",
      name: category?.name || "",
      slug: category?.slug || "",
      description: category?.description || "",
      sequence: category?.sequence ?? sequence,
      status: category?.status || "active",
      layout: category?.layout || "default",
      is_featured: !!category?.is_featured,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const { mutate, isPending } = useMutation({
    mutationFn: (values: TCategoryCreatePayload) =>
      category
        ? updateCategory(category._id, values as Partial<TCategory>)
        : createCategory({ ...values, ...(parent && { category: parent }) }),
    onSuccess: () => {
      toast.success(category ? "Category saved" : "Category added");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["category"] });
      setIsOpen(false);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The category could not be saved",
      );
    },
  });

  return (
    <FormModal
      title={category ? "Edit category" : `Add ${kind}`}
      label={category ? "Save changes" : `Add ${kind}`}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      isPending={isPending}
      onSubmit={handleSubmit((values) => mutate(values))}
    >
      <FormField id="name" label="Name *" error={errors.name?.message}>
        <FormControl
          id="name"
          aria-invalid={!!errors.name}
          {...register("name", {
            required: "Give the category a name",
            minLength: { value: 2, message: "Use at least 2 characters" },
            maxLength: { value: 50, message: "Use at most 50 characters" },
            // A saved category keeps its address when the name changes.
            onChange: (e) =>
              !category &&
              setValue("slug", toSlug(e.target.value), {
                shouldValidate: !!errors.slug,
              }),
          })}
        />
      </FormField>

      <FormField
        id="slug"
        label="Slug *"
        error={errors.slug?.message}
        helper={
          category
            ? "The web address. Links already shared stop working if you change it."
            : "The web address: /category/slug"
        }
      >
        <FormControl
          id="slug"
          aria-invalid={!!errors.slug}
          {...register("slug", {
            required: "The category needs a web address",
            maxLength: { value: 50, message: "Use at most 50 characters" },
          })}
        />
      </FormField>

      <FormField
        id="description"
        label="Description"
        error={errors.description?.message}
      >
        <FormControl
          as="textarea"
          id="description"
          {...register("description", {
            maxLength: { value: 500, message: "Use at most 500 characters" },
          })}
        />
      </FormField>

      <IconField field={register("icon")} />

      <div className="grid grid-cols-2 gap-4">
        <FormField id="layout" label="Home layout">
          <FormControl as="select" id="layout" {...register("layout")}>
            <option value="default">Default</option>
            <option value="standard">Standard</option>
            <option value="featured">Featured</option>
            <option value="minimal">Minimal</option>
          </FormControl>
        </FormField>
        <FormField
          id="sequence"
          label="Place in list *"
          error={errors.sequence?.message}
        >
          <FormControl
            type="number"
            id="sequence"
            min={1}
            max={100}
            aria-invalid={!!errors.sequence}
            {...register("sequence", {
              valueAsNumber: true,
              validate: (value) =>
                (Number.isInteger(value) && value >= 1 && value <= 100) ||
                "Use a whole number from 1 to 100",
            })}
          />
        </FormField>
      </div>

      <FormField id="status" label="Status">
        <FormControl as="select" id="status" {...register("status")}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FormControl>
      </FormField>

      <CheckField label="Featured" field={register("is_featured")} />
    </FormModal>
  );
};

export default CategoryModal;
