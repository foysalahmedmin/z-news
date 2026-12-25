import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TAiSourceHealth } from "@/types/admin-ai-automation.type";

export const SOURCE_HEALTH: Record<TAiSourceHealth, string> = {
  unchecked: "Not read yet",
  ok: "OK",
  degraded: "Unsteady",
  failing: "Failing",
  blocked: "Refused us",
};

const SourceHealth: React.FC<{ status: TAiSourceHealth }> = ({ status }) => (
  <StatusBadge status={status}>{SOURCE_HEALTH[status]}</StatusBadge>
);

export default SourceHealth;
