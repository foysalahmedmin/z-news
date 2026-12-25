"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import Loader from "@/components/partials/admin/Loader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import { cn } from "@/lib/utils";
import type { TWorkflowStageStatus } from "@/services/workflow.service";
import {
  fetchWorkflowByNewsId,
  startWorkflow,
  updateWorkflowStage,
} from "@/services/workflow.service";
import type { TNews } from "@/types/admin-news.type";
import type { ErrorResponse } from "@/types/response.type";
import { formatDateEn } from "@/utils/formatDate";
import type { AxiosError } from "axios";

type TNewsArticleWorkflowSectionProps = {
  news: TNews;
};

const readable = (name: string) => name.replace(/_/g, " ");

const NewsArticleWorkflowSection: React.FC<
  TNewsArticleWorkflowSectionProps
> = ({ news }) => {
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["news-workflow", news._id],
    queryFn: () => fetchWorkflowByNewsId(news._id),
    retry: false, // 404 until a workflow has been started
  });

  const onError = (error: AxiosError<ErrorResponse>) =>
    toast.error(
      error.response?.data?.message || "That did not work. Try again.",
    );
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["news-workflow", news._id] });
    // The last approval publishes the article.
    queryClient.invalidateQueries({ queryKey: ["news", news._id] });
  };

  const startMutation = useMutation({
    mutationFn: () => startWorkflow({ news: news._id, priority: "medium" }),
    onSuccess: () => {
      toast.success("Review started");
      refresh();
    },
    onError,
  });

  const stageMutation = useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      stage_name: string;
      status: TWorkflowStageStatus;
    }) => updateWorkflowStage(id, { ...payload, comment }),
    onSuccess: () => {
      toast.success("Stage updated");
      setComment("");
      refresh();
    },
    onError,
  });

  if (isLoading) return <Loader />;

  const workflow = data?.data;

  if (!workflow) {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="text-muted-foreground text-sm">
          This article is not in review yet.
        </p>
        <Button
          onClick={() => startMutation.mutate()}
          isLoading={startMutation.isPending}
        >
          Start review
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          Now in <strong>{readable(workflow.current_stage)}</strong>
          {workflow.deadline && `, due ${formatDateEn(workflow.deadline)}`}
        </p>
        <StatusBadge status={workflow.priority}>
          {workflow.priority} priority
        </StatusBadge>
      </div>

      <ol className="divide-y border-y">
        {workflow.stages.map((stage) => {
          const isActive = workflow.current_stage === stage.name;
          const answer = (status: TWorkflowStageStatus) =>
            stageMutation.mutate({
              id: workflow._id,
              stage_name: stage.name,
              status,
            });

          return (
            <li key={stage.name} className="space-y-2 py-4">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={cn(
                    "text-sm first-letter:uppercase",
                    isActive ? "font-semibold" : "text-muted-foreground",
                  )}
                >
                  {readable(stage.name)}
                </h3>
                <StatusBadge status={stage.status} />
              </div>

              <p className="text-muted-foreground text-xs">
                {stage.assignee?.name || "Nobody assigned"}
                {stage.updated_at &&
                  `, ${formatDateEn(stage.updated_at, true)}`}
              </p>

              {stage.comment && (
                <p className="bg-muted rounded-md p-3 text-sm">
                  {stage.comment}
                </p>
              )}

              {isActive && (
                <div className="space-y-3 pt-2">
                  <FormControl
                    as="textarea"
                    aria-label="Comment"
                    placeholder="Comment for the author"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="h-auto min-h-24 py-2"
                  />
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button
                      variant="outline"
                      className="danger max-sm:flex-1"
                      onClick={() => answer("rejected")}
                      disabled={stageMutation.isPending}
                    >
                      Send back
                    </Button>
                    <Button
                      className="max-sm:flex-1"
                      onClick={() => answer("approved")}
                      disabled={stageMutation.isPending}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default NewsArticleWorkflowSection;
