"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { type FieldErrors, FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";

import Loader from "@/components/partials/admin/Loader";
import { Button } from "@/components/ui/Button";
import useRole from "@/hooks/states/useRole";
import {
  createNewsBreak,
  deleteNewsBreak,
  deleteSelfNewsBreak,
  updateNewsBreak,
  updateSelfNewsBreak,
} from "@/services/admin-news-break.service";
import {
  createNewsHeadline,
  deleteNewsHeadline,
  deleteSelfNewsHeadline,
  updateNewsHeadline,
  updateSelfNewsHeadline,
} from "@/services/admin-news-headline.service";
import {
  createNews,
  fetchNews,
  updateNews,
  updateSelfNews,
} from "@/services/admin-news.service";
import type {
  TCreateNewsPayload,
  TStatus,
  TUpdateNewsPayload,
} from "@/types/admin-news.type";
import type { ErrorResponse } from "@/types/response.type";

import ArticleDetails from "./ArticleDetails";
import CategoriesAndTags from "./CategoriesAndTags";
import ContentEditor from "./ContentEditor";
import PollSelector from "./PollSelector";
import PublishSettings from "./PublishSettings";
import { newsSchema, type NewsFormData } from "./schema";
import TemplateSelector from "./TemplateSelector";

type NewsHeadlineBreakFields = {
  is_news_headline?: boolean;
  is_news_break?: boolean;
  headline_status?: TStatus;
  headline_published_at?: Date;
  headline_expired_at?: Date;
  break_status?: TStatus;
  break_published_at?: Date;
  break_expired_at?: Date;
};

type NewsArticleFormProps = {
  mode: "add" | "edit";
  /** Required when `mode === "edit"`. */
  newsId?: string;
};

const NewsArticleForm = ({ mode, newsId }: NewsArticleFormProps) => {
  const isEdit = mode === "edit";

  const { role, isEditorial } = useRole();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Fetch existing news data (edit mode only)
  const {
    data: newsData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["news", newsId],
    queryFn: () => fetchNews(newsId!),
    enabled: isEdit && !!newsId,
  });

  const methods = useForm<NewsFormData>({
    resolver: zodResolver(newsSchema),
    defaultValues: {
      title: "",
      sub_title: "",
      slug: "",
      description: "",
      content: "",
      category: "",
      status: isEdit ? "draft" : "published",
      layout: "default",
      is_featured: false,
      published_at: new Date(),
      tags: [],
      thumbnail: null,
      video: null,
      is_news_headline: false,
      is_news_break: false,
      content_type: "article",
      sensitivity_level: "public",
      fact_checked: false,
      meta_title: "",
      meta_description: "",
      canonical_url: "",
    },
  });

  // Authors submit for review; only the newsroom publishes.
  useEffect(() => {
    if (!isEdit && role && !isEditorial) methods.setValue("status", "pending");
  }, [isEdit, role, isEditorial, methods]);

  // A failed token refresh hard-navigates to sign-in (lib/admin-api.ts), and
  // closing/reloading the tab would drop edits too: ask before leaving.
  const { isDirty } = methods.formState;
  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  // Admin list views that show this article (or its headline/break).
  const invalidateNewsLists = () => {
    for (const key of [
      "news_articles",
      "news-calendar",
      "news-headlines",
      "news-breaks",
    ]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  // Reset form with fetched data (edit mode only)
  useEffect(() => {
    if (!isEdit || !newsData) return;

    const { data } = newsData;
    methods.reset({
      title: data?.title,
      sub_title: data?.sub_title,
      slug: data?.slug,
      description: data?.description,
      content: data?.content,
      thumbnail: data?.thumbnail?._id || null,
      video: data?.video?._id || null,
      youtube: data?.youtube,
      tags: data?.tags,
      event: data?.event?._id,
      category: data?.category?._id,
      categories: data?.categories?.map((category) => category._id),
      writer: data?.writer,
      layout: data?.layout,
      status: data?.status,
      is_featured: data?.is_featured,
      published_at: data?.published_at
        ? new Date(data?.published_at)
        : undefined,
      expired_at: data?.expired_at ? new Date(data?.expired_at) : undefined,

      // strategic fields
      meta_title: data?.meta_title || "",
      meta_description: data?.meta_description || "",
      canonical_url: data?.canonical_url || "",
      content_type: data?.content_type || "article",
      sensitivity_level: data?.sensitivity_level || "public",
      fact_checked: !!data?.fact_checked,
      series: data?.series,
      related_articles: data?.related_articles?.map((r) =>
        typeof r === "string" ? r : r._id,
      ),
      // Headline and Break data
      is_news_headline: !!data?.news_headline,
      is_news_break: !!data?.news_break,
      headline_status: data?.news_headline?.status as
        NewsFormData["headline_status"] | undefined,
      headline_published_at: data?.news_headline?.published_at
        ? new Date(data?.news_headline.published_at)
        : undefined,
      headline_expired_at: data?.news_headline?.expired_at
        ? new Date(data?.news_headline.expired_at)
        : undefined,
      break_status: data?.news_break?.status as
        NewsFormData["break_status"] | undefined,
      break_published_at: data?.news_break?.published_at
        ? new Date(data?.news_break.published_at)
        : undefined,
      break_expired_at: data?.news_break?.expired_at
        ? new Date(data?.news_break.expired_at)
        : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, newsData]);

  // TanStack Query mutation (create)
  const createNewsMutation = useMutation({
    mutationFn: async (data: TCreateNewsPayload & NewsHeadlineBreakFields) => {
      // Create news first
      const newsResponse = await createNews(data);
      const createdId = newsResponse?.data?._id;

      if (!createdId) {
        throw new Error("Failed to create news");
      }

      // Handle headline creation
      if (data.is_news_headline) {
        try {
          await createNewsHeadline({
            news: createdId,
            status: data.headline_status || "draft",
            published_at: data.headline_published_at,
            expired_at: data.headline_expired_at,
          });
        } catch {
          toast.error("News created but failed to create headline");
        }
      }

      // Handle break creation
      if (data.is_news_break) {
        try {
          await createNewsBreak({
            news: createdId,
            status: data.break_status || "draft",
            published_at: data.break_published_at,
            expired_at: data.break_expired_at,
          });
        } catch {
          toast.error("News created but failed to create break");
        }
      }

      return newsResponse;
    },
    onSuccess: (news) => {
      toast.success("News article created successfully");
      invalidateNewsLists();
      router.push(
        news?.data?._id
          ? `/admin/news-articles/${news?.data?._id}`
          : `/admin/news-articles`,
      );
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "Failed to create news article",
      );
    },
  });

  // TanStack Query mutation (update)
  const updateNewsMutation = useMutation({
    mutationFn: async (data: TUpdateNewsPayload & NewsHeadlineBreakFields) => {
      // Update news first
      const newsResponse = isEditorial
        ? await updateNews(newsId!, data)
        : await updateSelfNews(newsId!, data);

      const existingHeadline = newsData?.data?.news_headline;
      const existingBreak = newsData?.data?.news_break;

      // Handle headline update/create/delete
      if (data.is_news_headline) {
        const headlinePayload = {
          status: data.headline_status || "draft",
          published_at: data.headline_published_at,
          expired_at: data.headline_expired_at,
        };

        if (existingHeadline?._id) {
          try {
            await (isEditorial ? updateNewsHeadline : updateSelfNewsHeadline)(
              existingHeadline._id,
              {
                ...headlinePayload,
                expired_at: headlinePayload.expired_at ?? null,
              },
            );
          } catch {
            toast.error("News updated but failed to update headline");
          }
        } else {
          try {
            await createNewsHeadline({
              news: newsId!,
              ...headlinePayload,
            });
          } catch {
            toast.error("News updated but failed to create headline");
          }
        }
      } else if (existingHeadline?._id) {
        // Delete headline if checkbox is unchecked
        try {
          await (isEditorial ? deleteNewsHeadline : deleteSelfNewsHeadline)(
            existingHeadline._id,
          );
        } catch {
          toast.error("News updated but failed to delete headline");
        }
      }

      // Handle break update/create/delete
      if (data.is_news_break) {
        const breakPayload = {
          status: data.break_status || "draft",
          published_at: data.break_published_at,
          expired_at: data.break_expired_at,
        };

        if (existingBreak?._id) {
          try {
            await (isEditorial ? updateNewsBreak : updateSelfNewsBreak)(
              existingBreak._id,
              {
                ...breakPayload,
                expired_at: breakPayload.expired_at ?? null,
              },
            );
          } catch {
            toast.error("News updated but failed to update break");
          }
        } else {
          try {
            await createNewsBreak({
              news: newsId!,
              ...breakPayload,
            });
          } catch {
            toast.error("News updated but failed to create break");
          }
        }
      } else if (existingBreak?._id) {
        // Delete break if checkbox is unchecked
        try {
          await (isEditorial ? deleteNewsBreak : deleteSelfNewsBreak)(
            existingBreak._id,
          );
        } catch {
          toast.error("News updated but failed to delete break");
        }
      }

      return newsResponse;
    },
    onSuccess: () => {
      toast.success("News article updated successfully");
      queryClient.invalidateQueries({ queryKey: ["news", newsId] });
      queryClient.invalidateQueries({ queryKey: ["news-versions", newsId] });
      invalidateNewsLists();
      router.push(`/admin/news-articles/${newsId}`);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "Failed to update news article",
      );
    },
  });

  const onSubmit = (data: NewsFormData) => {
    // Extract headline/break data before creating the payload
    const {
      is_news_headline,
      is_news_break,
      headline_status,
      headline_published_at,
      headline_expired_at,
      break_status,
      break_published_at,
      break_expired_at,
      ...newsPayload
    } = data;

    const headlineBreakFields: NewsHeadlineBreakFields = {
      is_news_headline,
      is_news_break,
      headline_status,
      headline_published_at,
      headline_expired_at,
      break_status,
      break_published_at,
      break_expired_at,
    };

    if (isEdit) {
      updateNewsMutation.mutate({
        ...newsPayload,
        // Null empties a field, undefined leaves it as it was.
        event: newsPayload.event || null,
        expired_at: newsPayload.expired_at ?? null,
        ...headlineBreakFields,
      });
    } else {
      // The API takes no empty ids: a field without a value is left out.
      const filled = Object.fromEntries(
        Object.entries(newsPayload).filter(([, v]) => v !== null && v !== ""),
      ) as typeof newsPayload;
      createNewsMutation.mutate({ ...filled, ...headlineBreakFields });
    }
  };

  if (isEdit && isLoading) {
    return <Loader />;
  }

  // An empty form here would overwrite the article with nothing.
  if (isEdit && isError) {
    return (
      <div role="alert" className="space-y-4 py-16 text-center">
        <p className="text-muted-foreground">
          This article could not be loaded.
        </p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    );
  }

  const isPending =
    createNewsMutation.isPending || updateNewsMutation.isPending;

  // The first wrong field gets the focus by itself; the editor is not a field.
  const showErrors = (errors: FieldErrors<NewsFormData>) => {
    toast.error("Some fields need your attention");
    if (Object.keys(errors).every((name) => name === "content")) {
      document
        .getElementById("article-content")
        ?.scrollIntoView({ block: "center" });
    }
  };

  return (
    <div className="space-y-6">
      <FormProvider {...methods}>
        <form
          onSubmit={methods.handleSubmit(onSubmit, showErrors)}
          className="space-y-6"
        >
          {!isEdit && <TemplateSelector />}
          <ArticleDetails />
          <ContentEditor />
          <CategoriesAndTags />
          <PublishSettings />

          {/* Always in reach: the form is several screens long on a phone. */}
          <div className="bg-background sticky bottom-0 z-20 -mx-2 flex justify-end gap-3 border-t px-2 py-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 max-md:flex-1"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 max-md:flex-1"
              isLoading={isPending}
              disabled={isPending}
            >
              {isPending
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create article"}
            </Button>
          </div>
        </form>
      </FormProvider>

      {/* A form of its own: inside the one above, saving the poll would save
          the article too. It needs the article's id, so only when editing. */}
      {isEdit && newsId && <PollSelector newsId={newsId} />}
    </div>
  );
};

export default NewsArticleForm;
