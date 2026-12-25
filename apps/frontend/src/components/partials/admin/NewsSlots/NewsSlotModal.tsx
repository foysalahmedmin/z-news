"use client";

import FormField from "@/components/partials/admin/FormField";
import FormModal from "@/components/partials/admin/FormModal";
import type { TSearchItem } from "@/components/partials/admin/SearchList";
import SearchList from "@/components/partials/admin/SearchList";
import { FormControl } from "@/components/ui/FormControl";
import useRole from "@/hooks/states/useRole";
import useDebounce from "@/hooks/utils/useDebounce";
import {
  createNewsBreak,
  updateNewsBreak,
  updateSelfNewsBreak,
} from "@/services/admin-news-break.service";
import {
  createNewsHeadline,
  updateNewsHeadline,
  updateSelfNewsHeadline,
} from "@/services/admin-news-headline.service";
import { fetchBulkNews } from "@/services/admin-news.service";
import type { TNewsHeadline } from "@/types/admin-news-headline.type";
import { NEWS_HEADLINE_STATUS_OPTIONS } from "@/types/admin-news-headline.type";
import type { ErrorResponse } from "@/types/response.type";
import { allowedStatuses } from "@/utils/allowedStatuses";
import { fromDateInput, toDateInput } from "@/utils/dateInput";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const KINDS = {
  headline: {
    name: "headline",
    queryKey: "news-headlines",
    create: createNewsHeadline,
    update: updateNewsHeadline,
    updateOwn: updateSelfNewsHeadline,
  },
  break: {
    name: "breaking news",
    queryKey: "news-breaks",
    create: createNewsBreak,
    update: updateNewsBreak,
    updateOwn: updateSelfNewsBreak,
  },
};

type NewsSlotModalProps = {
  /** Where the article is shown: among the headlines, or as breaking news. */
  kind: keyof typeof KINDS;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** The entry to edit; left out when adding one. */
  entry?: Pick<
    TNewsHeadline,
    "_id" | "news" | "status" | "published_at" | "expired_at"
  >;
};

type SlotFormValues = {
  status: TNewsHeadline["status"];
  published_at: string;
  expired_at: string;
};

/** Puts an article among the headlines or the breaking news for a while. */
const NewsSlotModal: React.FC<NewsSlotModalProps> = ({
  kind,
  isOpen,
  setIsOpen,
  entry,
}) => {
  const queryClient = useQueryClient();
  const { isEditorial } = useRole();
  const { name, queryKey, create, update, updateOwn } = KINDS[kind];
  const [article, setArticle] = useState<TSearchItem>();
  const [search, setSearch] = useState("");
  const query = useDebounce(search.trim(), 400);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<SlotFormValues>();

  useEffect(() => {
    if (!isOpen) return;
    const news = entry?.news;
    setSearch("");
    setArticle(
      news && typeof news !== "string"
        ? { _id: news._id, title: news.title }
        : undefined,
    );
    reset({
      status: entry?.status || "draft",
      published_at: toDateInput(entry ? entry.published_at : new Date()),
      expired_at: toDateInput(entry?.expired_at),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const { data: found, isFetching } = useQuery({
    queryKey: ["news_articles", "options", query],
    queryFn: () =>
      fetchBulkNews({
        page: 1,
        limit: 20,
        sort: "-created_at",
        ...(query && { search: query }),
      }),
    enabled: isOpen,
    placeholderData: keepPreviousData,
  });

  // The chosen article stays on top, whatever the search brings back.
  const articles = [
    ...(article ? [article] : []),
    ...(found?.data || [])
      .filter(({ _id }) => _id !== article?._id)
      .map(({ _id, title }) => ({ _id, title })),
  ];

  const { mutate, isPending } = useMutation({
    mutationFn: ({ status, published_at, expired_at }: SlotFormValues) => {
      const payload = {
        news: article!._id,
        status,
        published_at: fromDateInput(published_at),
      };
      const expiry = fromDateInput(expired_at);
      return entry
        ? (isEditorial ? update : updateOwn)(entry._id, {
            ...payload,
            expired_at: expiry ?? null,
          })
        : create({ ...payload, expired_at: expiry });
    },
    onSuccess: () => {
      toast.success(entry ? "Changes saved" : `Added to the ${name}`);
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setIsOpen(false);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      const { message, sources } = error.response?.data || {};
      toast.error(
        sources?.[0]?.path === "news" && error.response?.status === 400
          ? `That article is already in the ${name}`
          : message || "That could not be saved",
      );
    },
  });

  return (
    <FormModal
      title={entry ? `Edit ${name}` : `Add ${name}`}
      label={entry ? "Save changes" : `Add ${name}`}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      isPending={isPending}
      onSubmit={handleSubmit((values) => article && mutate(values))}
    >
      <FormField
        id="article"
        label="Article *"
        error={isSubmitted && !article ? "Choose an article" : undefined}
      >
        <SearchList
          id="article"
          placeholder="Search by title"
          search={search}
          onSearch={setSearch}
          items={articles}
          isLoading={isFetching}
          selected={article ? [article._id] : []}
          onToggle={setArticle}
        />
      </FormField>

      <FormField
        id="status"
        label="Status"
        helper={
          isEditorial ? undefined : "Pending asks the newsroom to publish it."
        }
      >
        <FormControl
          as="select"
          id="status"
          className="capitalize"
          {...register("status")}
        >
          {allowedStatuses(
            NEWS_HEADLINE_STATUS_OPTIONS,
            isEditorial,
            entry?.status,
          ).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FormControl>
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          id="published_at"
          label="Shown from"
          error={errors.published_at?.message}
        >
          <FormControl
            type="datetime-local"
            id="published_at"
            aria-invalid={!!errors.published_at}
            {...register("published_at", {
              validate: (value, { status }) =>
                !!value || status !== "published" || "Choose when it goes live",
            })}
          />
        </FormField>
        <FormField
          id="expired_at"
          label="Shown until"
          error={errors.expired_at?.message}
          helper="Leave empty for no end."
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
    </FormModal>
  );
};

export default NewsSlotModal;
