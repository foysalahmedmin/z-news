import Statistics from "@/components/partials/admin/Statistics";
import type { TUser } from "@/types/admin-user.type";
import React from "react";

type UsersStatisticsSectionProps = {
  data?: TUser[];
};

const UsersStatisticsSection: React.FC<UsersStatisticsSectionProps> = ({
  data = [],
}) => {
  const count = (test: (user: TUser) => boolean) => data.filter(test).length;

  return (
    <Statistics
      items={[
        { title: "All users", value: data.length, icon: "users" },
        {
          title: "Authors",
          value: count(({ role }) => role === "author"),
          icon: "edit2",
        },
        {
          title: "Active",
          value: count(({ status }) => status === "in-progress"),
          icon: "check-circle",
        },
        {
          title: "Blocked",
          value: count(({ status }) => status === "blocked"),
          icon: "x-circle",
        },
      ]}
    />
  );
};

export default UsersStatisticsSection;
