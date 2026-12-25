import Statistics from "@/components/partials/admin/Statistics";
import React from "react";

type CategoriesStatisticsSectionProps = {
  meta?: {
    total?: number;
    statistics?: Record<string, number>;
  };
};

const CategoriesStatisticsSection: React.FC<
  CategoriesStatisticsSectionProps
> = ({ meta: { total = 0, statistics = {} } = {} }) => (
  <Statistics
    items={[
      { title: "Main categories", value: total, icon: "folder-open" },
      { title: "Active", value: statistics.active || 0, icon: "check-circle" },
      { title: "Inactive", value: statistics.inactive || 0, icon: "x-circle" },
      { title: "Featured", value: statistics.featured || 0, icon: "star" },
    ]}
  />
);

export default CategoriesStatisticsSection;
