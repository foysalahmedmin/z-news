"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Loader from "@/components/partials/admin/Loader";
import { Button } from "@/components/ui/Button";
import useAlert from "@/hooks/ui/useAlert";
import {
  fetchNewsVersions,
  restoreNewsVersion,
} from "@/services/admin-news.service";
import type { TArticleVersion, TNews } from "@/types/admin-news.type";
import type { ErrorResponse } from "@/types/response.type";
import { formatDateEn } from "@/utils/formatDate";
import type { AxiosError } from "axios";
import VersionDiffModal from "./VersionDiffModal";

type TNewsArticleHistorySectionProps = {
  news: TNews;
};

const NewsArticleHistorySection: React.FC<TNewsArticleHistorySectionProps> = ({
  news,
}) => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const [compared, setCompared] = useState<TArticleVersion | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["news-versions", news._id],
    queryFn: () => fetchNewsVersions(news._id),
  });

  const restoreMutation = useMutation({
    mutationFn: restoreNewsVersion,
    onSuccess: () => {
      toast.success("Version restored");
      queryClient.invalidateQueries({ queryKey: ["news", news._id] });
      queryClient.invalidateQueries({ queryKey: ["news-versions", news._id] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error?.response?.data?.message || "The version could not be restored",
      );
    },
  });

  const handleRestore = async (version: TArticleVersion) => {
    const ok = await confirm({
      title: `Restore version ${version.version_number}`,
      message: "The article's current text will be replaced by this version.",
      confirmText: "Restore",
      cancelText: "Cancel",
    });
    if (ok) restoreMutation.mutate(version._id);
  };

  if (isLoading) return <Loader />;

  const versions = data?.data || [];

  if (!versions.length) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        No earlier versions. One is kept each time the article is edited.
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y">
        {versions.map((v) => (
          <li
            key={v._id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0 text-sm">
              <p className="font-medium">
                Version {v.version_number}, {formatDateEn(v.created_at, true)}
              </p>
              <p className="text-muted-foreground">
                {[v.changed_by?.name, v.change_summary]
                  .filter(Boolean)
                  .join(": ")}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-border"
                onClick={() => setCompared(v)}
              >
                Compare
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-border"
                onClick={() => handleRestore(v)}
                disabled={restoreMutation.isPending}
              >
                Restore
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <VersionDiffModal
        isOpen={!!compared}
        onClose={() => setCompared(null)}
        version={compared}
        currentNews={news}
      />
    </>
  );
};

export default NewsArticleHistorySection;
