"use client";

import CheckField from "@/components/partials/admin/CheckField";
import FormField from "@/components/partials/admin/FormField";
import FormModal from "@/components/partials/admin/FormModal";
import { FormControl } from "@/components/ui/FormControl";
import { createBadge, updateBadge } from "@/services/admin-badge.service";
import type { TBadge, TBadgeCreatePayload } from "@/types/admin-badge.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type BadgeModalProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** The badge to edit; left out when adding one. */
  badge?: TBadge;
};

const KINDS = {
  reader: "Reader",
  engagement: "Engagement",
  loyalty: "Loyalty",
  contribution: "Contribution",
  achievement: "Achievement",
};

const RULES = {
  articles_read: "Articles read",
  comments_posted: "Comments posted",
  reading_streak: "Days of reading in a row",
  reputation_score: "Reputation score",
  years_member: "Years as a member",
  custom: "Given by hand",
};

const RARITIES = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

const renderOptions = (options: Record<string, string>) =>
  Object.entries(options).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

const wholeNumber = (value?: number) =>
  (Number.isInteger(value) && value! >= 0) || "Use a whole number, 0 or more";

const BadgeModal: React.FC<BadgeModalProps> = ({
  isOpen,
  setIsOpen,
  badge,
}) => {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TBadgeCreatePayload>();

  useEffect(() => {
    if (!isOpen) return;
    reset({
      name: badge?.name || "",
      description: badge?.description || "",
      icon: badge?.icon || "",
      category: badge?.category || "reader",
      criteria: {
        type: badge?.criteria?.type || "articles_read",
        threshold: badge?.criteria?.threshold ?? 0,
        description: badge?.criteria?.description || "",
      },
      rarity: badge?.rarity || "common",
      points: badge?.points ?? 0,
      is_active: badge?.is_active ?? true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const { mutate, isPending } = useMutation({
    mutationFn: (values: TBadgeCreatePayload) =>
      badge ? updateBadge(badge._id, values) : createBadge(values),
    onSuccess: () => {
      toast.success(badge ? "Badge saved" : "Badge added");
      queryClient.invalidateQueries({ queryKey: ["badges"] });
      setIsOpen(false);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The badge could not be saved",
      );
    },
  });

  return (
    <FormModal
      title={badge ? "Edit badge" : "Add badge"}
      label={badge ? "Save changes" : "Add badge"}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      isPending={isPending}
      onSubmit={handleSubmit((values) => mutate(values))}
    >
      <div className="grid grid-cols-[1fr_5rem] gap-4">
        <FormField id="name" label="Name *" error={errors.name?.message}>
          <FormControl
            id="name"
            aria-invalid={!!errors.name}
            {...register("name", {
              required: "Give the badge a name",
              maxLength: { value: 100, message: "Use at most 100 characters" },
            })}
          />
        </FormField>
        <FormField id="icon" label="Emoji *" error={errors.icon?.message}>
          <FormControl
            id="icon"
            className="text-center"
            aria-invalid={!!errors.icon}
            {...register("icon", { required: "Add one" })}
          />
        </FormField>
      </div>

      <FormField
        id="description"
        label="Description *"
        error={errors.description?.message}
      >
        <FormControl
          as="textarea"
          id="description"
          aria-invalid={!!errors.description}
          {...register("description", {
            required: "Say what the badge is for",
            maxLength: { value: 500, message: "Use at most 500 characters" },
          })}
        />
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="criteria_type" label="Earned by">
          <FormControl
            as="select"
            id="criteria_type"
            {...register("criteria.type")}
          >
            {renderOptions(RULES)}
          </FormControl>
        </FormField>
        <FormField
          id="threshold"
          label="How many *"
          error={errors.criteria?.threshold?.message}
        >
          <FormControl
            type="number"
            id="threshold"
            min={0}
            aria-invalid={!!errors.criteria?.threshold}
            {...register("criteria.threshold", {
              valueAsNumber: true,
              validate: wholeNumber,
            })}
          />
        </FormField>
      </div>

      <FormField
        id="criteria_description"
        label="How to earn it *"
        error={errors.criteria?.description?.message}
      >
        <FormControl
          id="criteria_description"
          placeholder="Read 10 articles"
          aria-invalid={!!errors.criteria?.description}
          {...register("criteria.description", {
            required: "Tell readers how to earn it",
          })}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <FormField id="category" label="Kind">
          <FormControl as="select" id="category" {...register("category")}>
            {renderOptions(KINDS)}
          </FormControl>
        </FormField>
        <FormField id="rarity" label="Rarity">
          <FormControl as="select" id="rarity" {...register("rarity")}>
            {renderOptions(RARITIES)}
          </FormControl>
        </FormField>
        <FormField id="points" label="Points *" error={errors.points?.message}>
          <FormControl
            type="number"
            id="points"
            min={0}
            aria-invalid={!!errors.points}
            {...register("points", {
              valueAsNumber: true,
              validate: wholeNumber,
            })}
          />
        </FormField>
      </div>

      <CheckField label="Readers can earn it" field={register("is_active")} />
    </FormModal>
  );
};

export default BadgeModal;
