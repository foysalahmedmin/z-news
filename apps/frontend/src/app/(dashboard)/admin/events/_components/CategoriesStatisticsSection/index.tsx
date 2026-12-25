import Statistics from "@/components/partials/admin/Statistics";
import React from "react";

type EventsStatisticsSectionProps = {
  meta?: {
    total?: number;
    statistics?: Record<string, number>;
  };
};

const EventsStatisticsSection: React.FC<EventsStatisticsSectionProps> = ({
  meta: { total = 0, statistics = {} } = {},
}) => (
  <Statistics
    items={[
      { title: "All events", value: total, icon: "calendar" },
      { title: "Active", value: statistics.active || 0, icon: "check-circle" },
      { title: "Inactive", value: statistics.inactive || 0, icon: "x-circle" },
      { title: "Featured", value: statistics.featured || 0, icon: "star" },
    ]}
  />
);

export default EventsStatisticsSection;
