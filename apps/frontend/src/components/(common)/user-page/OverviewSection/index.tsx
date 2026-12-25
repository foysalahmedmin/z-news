"use client";

import ReaderStats from "@/components/(common)/profile-page/ReaderStats";
import NewsCard from "@/components/cards/NewsCard";
import NewsCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCardSkeleton";
import { fetchMyBookmarks } from "@/services/bookmark.service";
import { fetchReaderDashboard } from "@/services/dashboard.service";
import { getMyProfile } from "@/services/user-profile.service";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

const OverviewSection: React.FC = () => {
  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  });
  const { data: saved, isPending } = useQuery({
    queryKey: ["my-bookmarks", "latest"],
    queryFn: () => fetchMyBookmarks({ limit: 3 }),
  });
  const { data: dashboard } = useQuery({
    queryKey: ["reader-dashboard"],
    queryFn: fetchReaderDashboard,
  });

  const stories = saved?.data?.filter(({ news }) => news) || [];
  const badges = dashboard?.data?.badge_progress || [];
  const earned = badges.filter((badge) => badge.earned);
  const next = badges
    .filter((badge) => !badge.earned)
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 3);

  return (
    <div className="space-y-10">
      <ReaderStats profile={profile?.data} />

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">সম্প্রতি সংরক্ষিত</h2>
          {!!stories.length && (
            <Link
              href="/user/bookmarks"
              className="py-2 text-sm underline underline-offset-4"
            >
              সব দেখুন
            </Link>
          )}
        </div>
        {isPending || stories.length ? (
          <div className="news-list">
            {isPending
              ? [1, 2, 3].map((key) => (
                  <NewsCardSkeleton key={key} type="list" />
                ))
              : stories.map(({ _id, news }) => (
                  <NewsCard
                    key={_id}
                    type="list"
                    news={news!}
                    classNameThumbnail="md:w-1/4"
                    classNameDescription="hidden"
                  />
                ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            পরে পড়ার জন্য সংবাদের নিচের বুকমার্ক বোতামে চাপ দিন, সংবাদটি এখানে
            থাকবে।
          </p>
        )}
      </section>

      {!!badges.length && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">অর্জন</h2>
          {!!earned.length && (
            <ul className="flex flex-wrap gap-2">
              {earned.map(({ badge }) => (
                <li
                  key={badge._id}
                  title={badge.description}
                  className="rounded-md border px-3 py-1.5 text-sm"
                >
                  {badge.name}
                </li>
              ))}
            </ul>
          )}
          <ul className="space-y-4">
            {next.map(({ badge, current, threshold, percentage }) => (
              <li key={badge._id} className="space-y-2">
                <div className="flex justify-between gap-4 text-sm">
                  <span title={badge.description}>{badge.name}</span>
                  <span className="text-muted-foreground">
                    {toBanglaNumber(current)}/{toBanglaNumber(threshold)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={badge.name}
                  aria-valuenow={Math.round(percentage)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="bg-muted h-1.5 overflow-hidden rounded-full"
                >
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default OverviewSection;
