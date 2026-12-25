import type { TAiSetting } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";

const NextRuns: React.FC<{ setting: TAiSetting }> = ({ setting }) => {
  if (setting.next_runs.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {setting.enabled
          ? "No times are set."
          : "None while the automation is switched off."}
      </p>
    );
  }
  return (
    <ol className="space-y-1.5 text-sm tabular-nums">
      {setting.next_runs.map((time) => (
        <li key={time}>{formatDateEn(time, true)}</li>
      ))}
    </ol>
  );
};

export default NextRuns;
