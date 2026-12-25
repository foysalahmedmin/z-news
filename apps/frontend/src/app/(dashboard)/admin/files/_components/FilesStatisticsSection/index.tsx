import Statistics from "@/components/partials/admin/Statistics";
import React from "react";

type FilesStatisticsSectionProps = {
  meta?: {
    total?: number;
    statistics?: Record<string, number>;
  };
};

const FilesStatisticsSection: React.FC<FilesStatisticsSectionProps> = ({
  meta: { total = 0, statistics = {} } = {},
}) => (
  <Statistics
    items={[
      { title: "All files", value: total, icon: "file" },
      { title: "Active", value: statistics.active || 0, icon: "check-circle" },
      { title: "Images", value: statistics.image || 0, icon: "image" },
      { title: "Videos", value: statistics.video || 0, icon: "video" },
    ]}
  />
);

export default FilesStatisticsSection;
