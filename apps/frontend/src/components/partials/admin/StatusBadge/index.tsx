import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  active: "success",
  approved: "success",
  completed: "success",
  ok: "success",
  published: "success",
  verified: "success",
  pending: "warning",
  high: "warning",
  degraded: "warning",
  featured: "warning",
  missed: "warning",
  partial: "warning",
  scheduled: "info",
  in_progress: "info",
  edited: "info",
  running: "info",
  medium: "info",
  blocked: "danger",
  failed: "danger",
  failing: "danger",
  flagged: "danger",
  inactive: "danger",
  rejected: "danger",
  urgent: "danger",
};

type StatusBadgeProps = {
  status?: string;
  className?: string;
  /** The text, when it differs from the status itself. */
  children?: React.ReactNode;
};

/** One look for every status and priority in the admin panel. */
const StatusBadge: React.FC<StatusBadgeProps> = ({
  status = "",
  className,
  children,
}) => (
  <span
    className={cn(
      "inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap first-letter:uppercase",
      TONES[status]
        ? `${TONES[status]} bg-accent/10 text-accent`
        : "bg-muted text-muted-foreground",
      className,
    )}
  >
    {children ?? status.replace(/[-_]/g, " ")}
  </span>
);

export default StatusBadge;
