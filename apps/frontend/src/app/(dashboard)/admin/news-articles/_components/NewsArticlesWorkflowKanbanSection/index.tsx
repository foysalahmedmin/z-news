"use client";

import Loader from "@/components/partials/admin/Loader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { fetchAllWorkflows } from "@/services/workflow.service";
import { formatDateEn } from "@/utils/formatDate";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

const COLUMNS = [
  { id: "drafting", title: "Drafting" },
  { id: "editing", title: "Editing" },
  { id: "reviewing", title: "Reviewing" },
  { id: "legal_review", title: "Legal review" },
  { id: "final_approval", title: "Final approval" },
];

const NewsArticlesWorkflowKanbanSection = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["workflows"],
    queryFn: () => fetchAllWorkflows({ limit: 100 }),
  });

  if (isLoading) return <Loader />;

  return (
    <div className="flex snap-x gap-4 overflow-x-auto pb-4">
      {COLUMNS.map(({ id, title }) => {
        const workflows =
          data?.data?.filter((w) => w.current_stage === id) || [];

        return (
          <section
            key={id}
            className="bg-muted/50 w-72 shrink-0 snap-start rounded-md p-3 xl:flex-1"
          >
            <h2 className="mb-3 text-sm font-semibold">
              {title}{" "}
              <span className="text-muted-foreground font-normal">
                {workflows.length}
              </span>
            </h2>

            {!workflows.length && (
              <p className="text-muted-foreground py-6 text-center text-sm">
                No articles
              </p>
            )}

            <ul className="space-y-2">
              {workflows.map((w) => {
                const assignee = w.stages.find((s) => s.name === id)?.assignee;

                return (
                  <li key={w._id} className="bg-card rounded-md border p-3">
                    <Link
                      href={`/admin/news-articles/${w.news?._id}`}
                      className="line-clamp-2 text-sm leading-snug font-medium hover:underline"
                    >
                      {w.news?.title || "Untitled article"}
                    </Link>
                    <p className="text-muted-foreground mt-2 text-xs">
                      {[
                        assignee?.name,
                        w.deadline && `Due ${formatDateEn(w.deadline)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "No deadline"}
                    </p>
                    <StatusBadge status={w.priority} className="mt-2" />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default NewsArticlesWorkflowKanbanSection;
