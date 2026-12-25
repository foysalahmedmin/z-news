import Statistics from "@/components/partials/admin/Statistics";
import type { TAdminDashboardData } from "@/types/dashboard.type";

type AdminStatisticsSectionProps = {
  data?: TAdminDashboardData["statistics"];
};

const AdminStatisticsSection = ({ data }: AdminStatisticsSectionProps) => (
  <Statistics
    items={[
      { title: "Views", value: data?.total_views || 0, icon: "eye" },
      { title: "Users", value: data?.total_users || 0, icon: "users" },
      {
        title: "Categories",
        value: data?.total_categories || 0,
        icon: "folder-open",
      },
      { title: "Articles", value: data?.total_news || 0, icon: "newspaper" },
      {
        title: "Comments",
        value: data?.total_comments || 0,
        icon: "message-square-quote",
      },
      { title: "Reactions", value: data?.total_reactions || 0, icon: "smile" },
      {
        title: "Pending review",
        value: data?.pending_news || 0,
        icon: "clock",
      },
      {
        title: "Flagged comments",
        value: data?.flagged_comments || 0,
        icon: "flag",
      },
    ]}
  />
);

export default AdminStatisticsSection;
