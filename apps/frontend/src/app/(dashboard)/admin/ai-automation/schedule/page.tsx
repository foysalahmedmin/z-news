"use client";

import DetailList from "@/components/partials/admin/DetailList";
import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import useRole from "@/hooks/states/useRole";
import { fetchAiSetting } from "@/services/admin-ai-automation.service";
import { useQuery } from "@tanstack/react-query";
import LoadFailed from "../_components/LoadFailed";
import NextRuns from "../_components/NextRuns";
import ScheduleForm from "./_components/ScheduleForm";

const AiSchedulePage = () => {
  const { isAdmin } = useRole();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["ai-setting"],
    queryFn: fetchAiSetting,
  });

  if (isLoading) return <Loader />;

  const setting = data?.data;
  if (!setting) return <LoadFailed onRetry={refetch} />;

  const { schedule, collector, limits } = setting;

  return (
    <div className="space-y-6">
      <PageHeader name="Schedule" />
      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-lg font-semibold">Next runs</h2>
          <NextRuns setting={setting} />
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          {isAdmin ? (
            // A change made elsewhere brings its own values.
            <ScheduleForm key={setting.version} setting={setting} />
          ) : (
            <DetailList
              title="Settings"
              items={[
                ["Times", schedule.times.join(", ") || "None"],
                ["Time zone", schedule.timezone],
                ["Late start allowed", `${schedule.grace_minutes} min`],
                ["Collecting", collector.enabled ? "On" : "Off"],
                ["Articles from the last", `${collector.window_hours} h`],
                ["Runs by hand", `${limits.run_now_per_hour} an hour`],
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AiSchedulePage;
