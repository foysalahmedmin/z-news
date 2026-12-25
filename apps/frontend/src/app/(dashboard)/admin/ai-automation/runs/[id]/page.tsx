"use client";

import DetailList from "@/components/partials/admin/DetailList";
import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { SETTINGS } from "@/config";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import { cn } from "@/lib/utils";
import {
  cancelAiRun,
  fetchAiRun,
} from "@/services/admin-ai-automation.service";
import { formatDateEn } from "@/utils/formatDate";
import { formatDuration } from "@/utils/formatDuration";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { toast } from "react-toastify";
import RunSources from "../../_components/RunSources";
import RunStatus, { isRunOpen } from "../../_components/RunStatus";
import { toastError } from "../../_components/toastError";

const LIST_URL = "/admin/ai-automation/runs";

const STAGES: Record<string, string> = {
  prepare: "Getting ready",
  collect: "Collecting articles",
  finalize: "Finishing",
};

const clock = (date: string) =>
  new Date(date).toLocaleTimeString("en-GB", { timeZone: SETTINGS.timezone });

const AiRunPage = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { isAdmin } = useRole();

  const { data, isLoading } = useQuery({
    queryKey: ["ai-run", id],
    queryFn: () => fetchAiRun(id),
    refetchInterval: ({ state }) =>
      isRunOpen(state.data?.data?.status) ? 3000 : false,
  });

  const { mutate: cancel, isPending } = useMutation({
    mutationFn: () => cancelAiRun(id),
    onSuccess: () => toast.success("The run is being cancelled"),
    onError: toastError,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-run", id] });
      queryClient.invalidateQueries({ queryKey: ["ai-runs"] });
    },
  });

  const handleCancel = async () => {
    const ok = await confirm({
      title: "Cancel this run",
      message:
        "It ends after the article it is reading now. Articles that are already stored stay.",
      confirmText: "Cancel the run",
      cancelText: "Keep it running",
    });
    if (ok) cancel();
  };

  if (isLoading) return <Loader />;

  const run = data?.data;
  if (!run) {
    return <RecordMissing name="run" listUrl={LIST_URL} listLabel="All runs" />;
  }

  const isOpen = isRunOpen(run.status);
  const isCancelling = isOpen && !!run.cancel_requested_at;
  const title = formatDateEn(run.scheduled_at, true);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { index: 0, name: "Runs", path: LIST_URL },
          { index: 1, name: title },
        ]}
        name={`Run of ${title}`}
        slot={
          isAdmin &&
          isOpen && (
            <Button
              variant="outline"
              className="danger"
              disabled={isCancelling}
              isLoading={isPending}
              onClick={handleCancel}
            >
              {isCancelling ? "Cancelling…" : "Cancel run"}
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <DetailList
            items={[
              ["Status", <RunStatus key="status" status={run.status} />],
              [
                "Now",
                run.status === "running" && STAGES[run.stage || "prepare"],
              ],
              [
                "Started by",
                run.trigger === "schedule"
                  ? "Schedule"
                  : run.triggered_by?.name || "Deleted user",
              ],
              ["Started", run.started_at && formatDateEn(run.started_at, true)],
              [
                "Took",
                run.started_at &&
                  run.finished_at &&
                  formatDuration(
                    +new Date(run.finished_at) - +new Date(run.started_at),
                  ),
              ],
              ["Cancelled by", run.cancelled_by?.name],
              [
                "Taken over",
                run.resumes > 0 &&
                  `${run.resumes} ${run.resumes === 1 ? "time" : "times"}, after the worker had stopped`,
              ],
            ]}
          />
          {run.error && (
            <p
              role="alert"
              className="danger bg-accent/10 text-accent rounded-md px-4 py-3 text-sm wrap-anywhere"
            >
              {run.error}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-lg font-semibold">Sources</h2>
          {run.sources.length > 0 ? (
            <RunSources sources={run.sources} />
          ) : (
            <p className="text-muted-foreground text-sm">
              {isOpen
                ? "Each source shows up here when it has been read."
                : "No source was read in this run."}
            </p>
          )}
        </CardContent>
      </Card>

      {!!run.log?.length && (
        <Card>
          <CardContent className="space-y-3">
            <h2 className="text-lg font-semibold">Log</h2>
            <ol className="space-y-1.5 text-sm">
              {run.log.map(({ at, level, message }, i) => (
                <li key={i} className="flex gap-4">
                  <time
                    dateTime={at}
                    className="text-muted-foreground shrink-0 tabular-nums"
                  >
                    {clock(at)}
                  </time>
                  <span
                    className={cn(
                      "min-w-0 wrap-anywhere",
                      level === "error" && "danger text-accent",
                      level === "warn" && "warning text-accent",
                    )}
                  >
                    {message}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AiRunPage;
