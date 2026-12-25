import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TAiRunSource } from "@/types/admin-ai-automation.type";
import { formatDuration } from "@/utils/formatDuration";
import Link from "next/link";

const STATUSES: Record<TAiRunSource["status"], string> = {
  ok: "OK",
  partial: "Partly done",
  failed: "Failed",
};

const factsOf = (result: TAiRunSource) =>
  [
    // A limit of the source, or pages that could not be read.
    result.added < result.found
      ? `${result.added} of ${result.found} new`
      : `${result.added} new`,
    result.partial > 0 && `${result.partial} without the full text`,
    result.duplicates > 0 && `${result.duplicates} already stored`,
    result.failed > 0 && `${result.failed} could not be read`,
    formatDuration(result.duration_ms),
  ].filter(Boolean);

/** What a run brought in from each outlet. */
const RunSources: React.FC<{ sources: TAiRunSource[] }> = ({ sources }) => (
  <ul className="divide-y border-t">
    {sources.map((result) => (
      <li
        key={result.source}
        className="flex items-start justify-between gap-4 py-3 text-sm last:pb-0"
      >
        <div className="min-w-0 space-y-1">
          <Link
            href={`/admin/ai-automation/sources/${result.source}`}
            className="hover:text-accent font-medium"
          >
            {result.name}
          </Link>
          <p className="meta-line text-muted-foreground tabular-nums">
            {factsOf(result).map((fact, i) => (
              <span key={i}>{fact}</span>
            ))}
          </p>
          {result.error && (
            <p className="text-muted-foreground wrap-anywhere">
              {result.error}
            </p>
          )}
        </div>
        <StatusBadge status={result.status}>
          {STATUSES[result.status]}
        </StatusBadge>
      </li>
    ))}
  </ul>
);

export default RunSources;
