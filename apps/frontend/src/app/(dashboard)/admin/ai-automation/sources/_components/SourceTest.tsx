"use client";

import StatusBadge from "@/components/partials/admin/StatusBadge";
import { fetchAiCommand } from "@/services/admin-ai-automation.service";
import type { TAiCommand } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

export const isTestOpen = (command?: TAiCommand) =>
  !command || command.status === "pending" || command.status === "claimed";

/** The command of a test, asked for again until the worker has answered. */
export const useSourceTest = (id?: string) =>
  useQuery({
    queryKey: ["ai-command", id],
    queryFn: () => fetchAiCommand(id!),
    enabled: !!id,
    refetchInterval: ({ state }) =>
      isTestOpen(state.data?.data) && !state.error ? 2000 : false,
  });

/** What the worker found with the settings of the form. Nothing is stored. */
const SourceTest: React.FC<{ id: string }> = ({ id }) => {
  const { data, isError } = useSourceTest(id);
  const command = data?.data;

  if (isError) {
    return (
      <p role="alert" className="text-sm">
        The result of the test could not be loaded. Test again.
      </p>
    );
  }

  if (!command || isTestOpen(command)) {
    return (
      <p
        role="status"
        className="text-muted-foreground flex items-center gap-2 text-sm"
      >
        <Loader2 className="size-4 shrink-0 animate-spin" />
        Reading a few articles. An outlet that asks for long pauses can take a
        minute.
      </p>
    );
  }

  const { result, error } = command;
  if (!result) {
    return (
      <p role="alert" className="text-sm wrap-anywhere">
        {error || "The worker did not answer. Test again."}
      </p>
    );
  }

  return (
    <section aria-label="Result of the test" className="space-y-3 text-sm">
      <p role="status" className="font-medium">
        {result.found === 0
          ? "No articles found at these addresses."
          : `${result.found} articles listed, ${result.items.length} tried.`}
      </p>
      {result.errors.length > 0 && (
        <ul className="danger text-accent space-y-1">
          {result.errors.map((message) => (
            <li key={message} className="wrap-anywhere">
              {message}
            </li>
          ))}
        </ul>
      )}
      {result.items.length > 0 && (
        <ul className="divide-y border-t">
          {result.items.map(({ url, article, error: problem }) => (
            <li key={url} className="space-y-1 py-3">
              <div className="flex items-start justify-between gap-4">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-accent min-w-0 font-medium wrap-anywhere"
                >
                  {article?.title || url}
                </a>
                {article ? (
                  <StatusBadge
                    status={
                      article.content_status === "full" ? "ok" : "partial"
                    }
                  >
                    {article.content_status === "full"
                      ? "Full text"
                      : "Not the full text"}
                  </StatusBadge>
                ) : (
                  <StatusBadge status="failed" />
                )}
              </div>
              {article ? (
                <p className="meta-line text-muted-foreground">
                  <span>{article.word_count} words</span>
                  <span>{article.language}</span>
                  <span>
                    {article.published_at
                      ? formatDateEn(article.published_at, true)
                      : "No date found"}
                  </span>
                  {article.content_kind === "live" && <span>Live page</span>}
                </p>
              ) : (
                <p className="text-muted-foreground wrap-anywhere">{problem}</p>
              )}
              {article?.lede && (
                <p className="text-muted-foreground line-clamp-2">
                  {article.lede}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default SourceTest;
