import Statistics from "@/components/partials/admin/Statistics";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatTimeAgo } from "@/lib/utils";
import type { TModerationQueue } from "@/types/dashboard.type";
import Link from "next/link";

type ModerationQueueSectionProps = {
  data: TModerationQueue;
};

const ModerationQueueSection = ({ data }: ModerationQueueSectionProps) => {
  return (
    <section className="space-y-6">
      <Statistics
        items={[
          {
            title: "Pending articles",
            value: data.pending_news_count,
            icon: "clock",
          },
          {
            title: "Flagged comments",
            value: data.flagged_comments_count,
            icon: "flag",
          },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Review queue</CardTitle>
        </CardHeader>
        <CardContent>
          {data.queue.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nothing awaiting review</p>
          ) : (
            <ul className="divide-border divide-y">
              {data.queue.map((item) => (
                <li
                  key={item._id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between md:gap-4"
                >
                  <Link
                    href={`/admin/news-articles/edit/${item._id}`}
                    className="line-clamp-2 min-w-0 text-sm font-medium hover:underline"
                  >
                    {item.title}
                  </Link>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={item.status} />
                    <span className="text-muted-foreground text-xs">
                      {formatTimeAgo(item.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default ModerationQueueSection;
