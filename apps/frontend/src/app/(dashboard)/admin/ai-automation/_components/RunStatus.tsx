import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TAiRunStatus } from "@/types/admin-ai-automation.type";

export const RUN_STATUSES: Record<TAiRunStatus, string> = {
  queued: "Waiting",
  running: "Running",
  completed: "Done",
  partial: "Partly done",
  failed: "Failed",
  cancelled: "Cancelled",
  missed: "Missed",
  skipped: "Skipped",
};

/** A run that is waiting or going on changes by itself: ask again. */
export const isRunOpen = (status?: TAiRunStatus) =>
  status === "queued" || status === "running";

const RunStatus: React.FC<{ status: TAiRunStatus }> = ({ status }) => (
  <StatusBadge status={status}>{RUN_STATUSES[status]}</StatusBadge>
);

export default RunStatus;
