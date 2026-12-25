"use client";

import FormField from "@/components/partials/admin/FormField";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import useRole from "@/hooks/states/useRole";
import { reviewAiSourceTerms } from "@/services/admin-ai-automation.service";
import type { TAiSource } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { toastError } from "../../_components/toastError";

/** Who read the outlet's terms and what they allow; needed before it is used. */
const SourceTerms: React.FC<{ source: TAiSource }> = ({ source }) => {
  const queryClient = useQueryClient();
  const { isAdmin } = useRole();
  const [isAgain, setIsAgain] = useState(false);
  const { terms_reviewed: review, health, homepage_url } = source;
  const isRefused = health.status === "blocked";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ note: string }>({ defaultValues: { note: "" } });

  const { mutate, isPending } = useMutation({
    mutationFn: ({ note }: { note: string }) =>
      reviewAiSourceTerms(source._id, note.trim()),
    onSuccess: () => {
      toast.success("Review saved");
      reset();
      setIsAgain(false);
      queryClient.invalidateQueries({ queryKey: ["ai-source", source._id] });
      queryClient.invalidateQueries({ queryKey: ["ai-sources"] });
    },
    onError: toastError,
  });

  const isOpen = isAdmin && (!review || isRefused || isAgain);
  const link = (href: string, label: string) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="hover:text-accent underline underline-offset-4"
    >
      {label}
    </a>
  );

  return (
    <div className="space-y-4 text-sm">
      {isRefused && (
        <p
          role="alert"
          className="danger bg-accent/10 text-accent rounded-md px-4 py-3"
        >
          This outlet refused us several times. It is not read until its terms
          have been reviewed again.
        </p>
      )}

      {review ? (
        <div className="space-y-1">
          <p className="wrap-anywhere">{review.note}</p>
          <p className="text-muted-foreground">
            {review.by?.name || "Deleted user"}, {formatDateEn(review.at, true)}
          </p>
        </div>
      ) : (
        <p>
          Nobody has reviewed the terms yet. The source cannot be used before.
        </p>
      )}

      {isAdmin && !isOpen && (
        <Button
          variant="outline"
          className="border-border"
          onClick={() => setIsAgain(true)}
        >
          Review again
        </Button>
      )}

      {isOpen && (
        <form
          noValidate
          onSubmit={handleSubmit((values) => mutate(values))}
          className="space-y-4"
        >
          <p className="text-muted-foreground max-w-[70ch]">
            Read the terms of use on {link(homepage_url, source.host)} and its{" "}
            {link(new URL("/robots.txt", homepage_url).href, "robots.txt")},
            then write down what they allow.
          </p>
          <FormField
            id="note"
            label="What the terms allow *"
            error={errors.note?.message}
          >
            <FormControl
              as="textarea"
              id="note"
              maxLength={1000}
              aria-invalid={!!errors.note}
              {...register("note", {
                validate: (note) =>
                  note.trim().length >= 5 || "Write what the terms allow",
              })}
            />
          </FormField>
          <div className="flex justify-end">
            <Button
              type="submit"
              className="h-11 max-md:flex-1 md:h-10"
              isLoading={isPending}
            >
              {isPending ? "Saving…" : "Save review"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export default SourceTerms;
