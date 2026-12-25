"use client";

import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import {
  fetchAiRuns,
  fetchAiSetting,
  fetchAiSources,
  startAiRun,
  stopAiAutomation,
  updateAiSetting,
} from "@/services/admin-ai-automation.service";
import type { TAiSourceHealth } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import LoadFailed from "./_components/LoadFailed";
import NextRuns from "./_components/NextRuns";
import RunSources from "./_components/RunSources";
import RunStatus, { isRunOpen } from "./_components/RunStatus";
import SourceHealth from "./_components/SourceHealth";
import { toastError } from "./_components/toastError";

const ROOT = "/admin/ai-automation";
const TROUBLE: TAiSourceHealth[] = ["degraded", "failing", "blocked"];

const AiAutomationPage = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const confirm = useAlert();
  const { isAdmin } = useRole();

  const {
    data: settingData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["ai-setting"],
    queryFn: fetchAiSetting,
    refetchInterval: 10000,
  });

  const { data: runs } = useQuery({
    queryKey: ["ai-runs", "latest"],
    queryFn: () => fetchAiRuns({ limit: 1, sort: "-scheduled_at" }),
    refetchInterval: ({ state }) =>
      isRunOpen(state.data?.data?.[0]?.status) ? 3000 : 10000,
  });

  const { data: sources } = useQuery({
    queryKey: ["ai-sources", "all"],
    queryFn: () => fetchAiSources({ limit: 100, sort: "name" }),
  });

  const onSaved = (response: Awaited<ReturnType<typeof fetchAiSetting>>) => {
    queryClient.setQueryData(["ai-setting"], response);
    queryClient.invalidateQueries({ queryKey: ["ai-runs"] });
  };

  const toggle = useMutation({
    mutationFn: (enabled: boolean) => updateAiSetting({ enabled }),
    onSuccess: (response) => {
      onSaved(response);
      toast.success(
        response.data?.enabled ? "AI automation is on" : "AI automation is off",
      );
    },
    onError: toastError,
  });

  const stop = useMutation({
    mutationFn: stopAiAutomation,
    onSuccess: (response) => {
      onSaved(response);
      toast.success("Everything has been stopped");
    },
    onError: toastError,
  });

  const start = useMutation({
    mutationFn: startAiRun,
    onSuccess: ({ data: run }) => {
      queryClient.invalidateQueries({ queryKey: ["ai-runs"] });
      if (run) router.push(`${ROOT}/runs/${run._id}`);
    },
    onError: toastError,
  });

  const handleStop = async () => {
    const ok = await confirm({
      title: "Stop everything now",
      message:
        "The automation is switched off and the run that is going on breaks off at once. Articles that are already stored stay.",
      confirmText: "Stop now",
      cancelText: "Cancel",
    });
    if (ok) stop.mutate();
  };

  if (isLoading) return <Loader />;

  const setting = settingData?.data;
  if (!setting) return <LoadFailed onRetry={refetch} />;

  const { enabled, worker, stop_requested_at } = setting;
  const run = runs?.data?.[0];
  const isBusy = isRunOpen(run?.status);
  const troubled = (sources?.data ?? []).filter(
    ({ is_enabled, health }) => is_enabled && TROUBLE.includes(health.status),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        name="AI Automation"
        slot={
          isAdmin && (
            <>
              {(enabled || isBusy) && (
                <Button
                  variant="outline"
                  className="danger"
                  isLoading={stop.isPending}
                  onClick={handleStop}
                >
                  Stop everything
                </Button>
              )}
              <Button
                disabled={!enabled || !worker.is_online || isBusy}
                isLoading={start.isPending}
                onClick={() => start.mutate()}
              >
                <Play className="size-4" /> Run now
              </Button>
            </>
          )
        }
      />

      <Card>
        <CardContent className="divide-y [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2 className="font-semibold">
                {enabled ? "The automation is on" : "The automation is off"}
              </h2>
              <p className="text-muted-foreground text-sm">
                {enabled
                  ? "Articles are collected from the sources at the times of the schedule."
                  : stop_requested_at
                    ? `Stopped by hand on ${formatDateEn(stop_requested_at, true)}. Nothing runs until it is switched on.`
                    : "Nothing runs until it is switched on."}
              </p>
            </div>
            {isAdmin && (
              <Switch
                aria-label="AI automation"
                checked={enabled}
                disabled={toggle.isPending || stop.isPending}
                onChange={(value) => toggle.mutate(value)}
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2 className="font-semibold">Worker</h2>
              <p className="text-muted-foreground text-sm">
                {worker.is_online
                  ? "The program that does the work is running."
                  : worker.heartbeat_at
                    ? `Last seen on ${formatDateEn(worker.heartbeat_at, true)}. Runs and tests wait until it is started again on the server.`
                    : "It has never been started on this server."}
              </p>
            </div>
            <StatusBadge status={worker.is_online ? "ok" : "failed"}>
              {worker.is_online ? "Running" : "Not running"}
            </StatusBadge>
          </div>
        </CardContent>
      </Card>

      {troubled.length > 0 && (
        <Card>
          <CardContent className="space-y-3">
            <h2 className="text-lg font-semibold">Sources in trouble</h2>
            <ul className="divide-y border-t">
              {troubled.map(({ _id, name, health }) => (
                <li
                  key={_id}
                  className="flex items-start justify-between gap-4 py-3 text-sm last:pb-0"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`${ROOT}/sources/${_id}`}
                      className="hover:text-accent font-medium"
                    >
                      {name}
                    </Link>
                    {health.last_error && (
                      <p className="text-muted-foreground wrap-anywhere">
                        {health.last_error}
                      </p>
                    )}
                  </div>
                  <SourceHealth status={health.status} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="text-lg font-semibold">
                {isBusy ? "Run going on" : "Last run"}
              </h2>
              {run && <RunStatus status={run.status} />}
            </div>
            {run ? (
              <>
                <p className="text-sm">
                  <Link
                    href={`${ROOT}/runs/${run._id}`}
                    className="hover:text-accent underline underline-offset-4"
                  >
                    {formatDateEn(run.scheduled_at, true)}
                  </Link>
                </p>
                {run.sources.length > 0 && <RunSources sources={run.sources} />}
                {run.error && (
                  <p className="text-muted-foreground text-sm wrap-anywhere">
                    {run.error}
                  </p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground text-sm">No run yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <h2 className="text-lg font-semibold">Next runs</h2>
            <NextRuns setting={setting} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AiAutomationPage;
