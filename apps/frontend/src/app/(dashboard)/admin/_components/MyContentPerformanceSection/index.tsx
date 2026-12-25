import Statistics from "@/components/partials/admin/Statistics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { TMyContentPerformance } from "@/types/dashboard.type";
import { Eye } from "lucide-react";
import Link from "next/link";
import TrendAreaChart from "../TrendAreaChart";

// Presentational "My Content Performance" section for the Editorial-tier
// dashboard, shown only to author/contributor viewers (the parent
// EditorialTierDashboard renders this only when the /api/dashboard/editorial
// response includes `my_content`). Reuses TrendAreaChart and StatisticCard
// as-is, matching the Admin tier's composition style.
type MyContentPerformanceSectionProps = {
  data: TMyContentPerformance;
};

const MyContentPerformanceSection = ({
  data,
}: MyContentPerformanceSectionProps) => {
  const { by_status } = data;

  return (
    <section className="space-y-6">
      <Statistics
        items={[
          { title: "Drafts", value: by_status.draft, icon: "file-edit" },
          { title: "Pending", value: by_status.pending, icon: "clock" },
          {
            title: "Scheduled",
            value: by_status.scheduled,
            icon: "calendar-clock",
          },
          {
            title: "Published",
            value: by_status.published,
            icon: "check-circle",
          },
          { title: "Archived", value: by_status.archived, icon: "archive" },
        ]}
      />

      <Statistics
        items={[
          { title: "Views", value: data.total_views, icon: "eye" },
          {
            title: "Comments",
            value: data.total_comments,
            icon: "message-square-quote",
          },
          { title: "Reactions", value: data.total_reactions, icon: "smile" },
        ]}
      />

      <TrendAreaChart
        title="My Article Views"
        description="Views on your articles, last 30 days"
        data={data.view_trend}
      />

      <Card>
        <CardHeader>
          <CardTitle>Top Articles</CardTitle>
        </CardHeader>
        <CardContent>
          {data.top_articles.length === 0 ? (
            <p className="text-muted-foreground text-sm">No articles yet</p>
          ) : (
            <ul className="divide-border divide-y">
              {data.top_articles.map((article) => (
                <li
                  key={article._id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/news/${article.slug}`}
                    className="min-w-0 truncate text-sm font-medium hover:underline"
                  >
                    {article.title}
                  </Link>
                  <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
                    <Eye className="size-3.5" />
                    {article.view_count.toLocaleString("en-US")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default MyContentPerformanceSection;
