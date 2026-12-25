"use client";

import Statistics from "@/components/partials/admin/Statistics";
import { Card, CardContent } from "@/components/ui/Card";
import useUser from "@/hooks/states/useUser";
import useAlert from "@/hooks/ui/useAlert";
import { fetchCategoriesTree } from "@/services/admin-category.service";
import {
  deleteNews,
  deleteSelfNews,
  fetchBulkNews,
  updateNews,
  updateSelfNews,
} from "@/services/admin-news.service";
import { fetchWritersUsers } from "@/services/admin-user.service";
import type { TNews } from "@/types/admin-news.type";
import type { ErrorResponse } from "@/types/response.type";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { toast } from "react-toastify";
import type { TNewsFilters } from "./NewsFilters";
import NewsFilters from "./NewsFilters";
import NewsTable from "./NewsTable";

type NewsListProps = {
  /** Only this person's articles. */
  author?: string;
  initialSearch?: string;
};

/**
 * Counts, filters and table of the articles. The API itself limits an author to
 * their own articles; editors and admins get everyone's.
 */
const NewsList: React.FC<NewsListProps> = ({ author, initialSearch = "" }) => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { user } = useUser();
  const role = user?.info?.role || "";
  const isAdmin = ["super-admin", "admin"].includes(role);
  const seesEveryone = isAdmin || role === "editor";

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState("-published_at");
  const [filters, setFilters] = useState<TNewsFilters>({});

  const params = Object.fromEntries(
    Object.entries({
      page,
      limit,
      search,
      sort: sort || "-published_at",
      ...filters,
      ...(author && { author }),
    }).filter(([, value]) => value !== "" && value !== undefined),
  );

  const { data, isLoading, isError } = useQuery({
    queryKey: ["news_articles", params],
    queryFn: () => fetchBulkNews(params),
    placeholderData: keepPreviousData,
  });

  const { data: categories } = useQuery({
    queryKey: ["categories", "tree"],
    queryFn: () => fetchCategoriesTree({ sort: "sequence", limit: 100 }),
  });

  const { data: writers } = useQuery({
    queryKey: ["users", "writers"],
    queryFn: () => fetchWritersUsers({ limit: 100 }),
    enabled: seesEveryone && !author,
  });

  const onDone = (message: string) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: ["news_articles"] });
  };
  const onError = (error: AxiosError<ErrorResponse>) =>
    toast.error(
      error.response?.data?.message || "That did not work. Try again.",
    );

  const { mutate: toggleFeatured } = useMutation({
    mutationFn: ({ _id, is_featured, thumbnail }: TNews) =>
      (seesEveryone ? updateNews : updateSelfNews)(_id, {
        is_featured: !is_featured,
        ...(thumbnail?._id && { thumbnail: thumbnail._id }),
      }),
    onSuccess: () => onDone("Article updated"),
    onError,
  });

  const { mutate: remove } = useMutation({
    mutationFn: isAdmin ? deleteNews : deleteSelfNews,
    onSuccess: () => onDone("Article moved to the recycle bin"),
    onError,
  });

  const handleDelete = async (news: TNews) => {
    const ok = await confirm({
      title: "Delete article",
      message: `“${news.title}” will be moved to the recycle bin.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) remove(news._id);
  };

  const { total = 0, statistics = {} } = (data?.meta ?? {}) as {
    total?: number;
    statistics?: Record<string, number>;
  };

  return (
    <div className="space-y-6">
      <Statistics
        items={[
          { title: "Articles", value: total, icon: "newspaper" },
          {
            title: "Published",
            value: statistics.published || 0,
            icon: "check-circle",
          },
          { title: "Drafts", value: statistics.draft || 0, icon: "file-text" },
          {
            title: "Pending review",
            value: statistics.pending || 0,
            icon: "clock",
          },
        ]}
      />

      <Card>
        <CardContent className="space-y-4">
          <NewsFilters
            filters={filters}
            onChange={(change) => {
              setFilters((prev) => ({ ...prev, ...change }));
              setPage(1);
            }}
            categories={categories?.data || []}
            authors={seesEveryone && !author ? writers?.data || [] : undefined}
          />
          <NewsTable
            data={data?.data}
            isLoading={isLoading}
            isError={isError}
            onDelete={handleDelete}
            onToggleFeatured={toggleFeatured}
            state={{
              total,
              page,
              setPage,
              limit,
              setLimit,
              search,
              setSearch,
              sort,
              setSort,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default NewsList;
