"use client";

import CheckField from "@/components/partials/admin/CheckField";
import FormField from "@/components/partials/admin/FormField";
import FormModal from "@/components/partials/admin/FormModal";
import IconField from "@/components/partials/admin/IconField";
import { FormControl } from "@/components/ui/FormControl";
import { fetchCategoriesTree } from "@/services/admin-category.service";
import { createEvent, updateEvent } from "@/services/admin-event.service";
import type { TEvent, TEventCreatePayload } from "@/types/admin-event.type";
import type { ErrorResponse } from "@/types/response.type";
import { fromDateInput, toDateInput } from "@/utils/dateInput";
import { flattenCategories } from "@/utils/flattenCategories";
import { toSlug } from "@/utils/toSlug";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type EventModalProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** The event to edit; left out when adding one. */
  event?: TEvent;
};

type EventFormValues = Omit<
  TEventCreatePayload,
  "category" | "published_at" | "expired_at"
> & {
  category: string;
  published_at: string;
  expired_at: string;
};

const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  setIsOpen,
  event,
}) => {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EventFormValues>();

  useEffect(() => {
    if (!isOpen) return;
    reset({
      icon: event ? event.icon || "" : "calendar",
      name: event?.name || "",
      slug: event?.slug || "",
      description: event?.description || "",
      category: event?.category?._id || "",
      status: event?.status || "active",
      layout: event?.layout || "default",
      is_featured: !!event?.is_featured,
      published_at: toDateInput(event?.published_at || new Date()),
      expired_at: toDateInput(event?.expired_at),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const { data: categories } = useQuery({
    queryKey: ["categories", "tree", "active"],
    queryFn: () =>
      fetchCategoriesTree({ sort: "sequence", limit: 100, status: "active" }),
    enabled: isOpen,
  });
  const options = flattenCategories(categories?.data);

  const { mutate, isPending } = useMutation({
    mutationFn: ({
      category,
      published_at,
      expired_at,
      ...values
    }: EventFormValues) => {
      const payload = { ...values, published_at: fromDateInput(published_at) };
      const expiry = fromDateInput(expired_at);
      return event
        ? updateEvent(event._id, {
            ...payload,
            category: category || null,
            expired_at: expiry ?? null,
          })
        : createEvent({
            ...payload,
            category: category || undefined,
            expired_at: expiry,
          });
    },
    onSuccess: () => {
      toast.success(event ? "Event saved" : "Event added");
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setIsOpen(false);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The event could not be saved",
      );
    },
  });

  return (
    <FormModal
      title={event ? "Edit event" : "Add event"}
      label={event ? "Save changes" : "Add event"}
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
            required: "Give the event a name",
            minLength: { value: 2, message: "Use at least 2 characters" },
            maxLength: { value: 100, message: "Use at most 100 characters" },
            // A saved event keeps its address when the name changes.
            onChange: (e) =>
              !event &&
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
          event
            ? "The web address. Links already shared stop working if you change it."
            : "The web address: /event/slug"
        }
      >
        <FormControl
          id="slug"
          aria-invalid={!!errors.slug}
          {...register("slug", { required: "The event needs a web address" })}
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

      <FormField id="category" label="Category">
        {/* The key selects the saved value once the options are here. */}
        <FormControl
          key={options.length}
          as="select"
          id="category"
          {...register("category")}
        >
          <option value="">No category</option>
          {options.map(({ _id, name, depth }) => (
            <option key={_id} value={_id}>
              {"– ".repeat(depth) + name}
            </option>
          ))}
        </FormControl>
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          id="published_at"
          label="Starts *"
          error={errors.published_at?.message}
        >
          <FormControl
            type="datetime-local"
            id="published_at"
            aria-invalid={!!errors.published_at}
            {...register("published_at", { required: "Choose when it starts" })}
          />
        </FormField>
        <FormField
          id="expired_at"
          label="Ends"
          error={errors.expired_at?.message}
          helper="Leave empty to keep it on the site."
        >
          <FormControl
            type="datetime-local"
            id="expired_at"
            min={watch("published_at")}
            aria-invalid={!!errors.expired_at}
            {...register("expired_at", {
              validate: (value, { published_at }) =>
                !value ||
                value > published_at ||
                "The end must come after the start",
            })}
          />
        </FormField>
      </div>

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
        <FormField id="status" label="Status">
          <FormControl as="select" id="status" {...register("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FormControl>
        </FormField>
      </div>

      <CheckField label="Featured" field={register("is_featured")} />
    </FormModal>
  );
};

export default EventModal;
