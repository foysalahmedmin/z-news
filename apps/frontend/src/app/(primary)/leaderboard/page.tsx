import Avatar from "@/components/ui/Avatar";
import { getTopUsers } from "@/services/user-profile.service";
import type { TUserProfile } from "@/types/user-profile.type";
import { formatCount } from "@/utils/formatCount";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "সেরা পাঠক",
  description: "Z-News-এ সবচেয়ে বেশি পয়েন্ট পাওয়া পাঠকদের তালিকা।",
};

const getTopBadge = ({ badges }: TUserProfile) =>
  badges
    .map((badge) => badge.badge_id)
    .filter(Boolean)
    .sort((a, b) => b.points - a.points)[0];

const LeaderboardPage = async () => {
  const { data } = await getTopUsers(20).catch(() => ({ data: [] }));
  const profiles = (data || []).filter(
    (profile) => profile.user && profile.reputation_score > 0,
  );

  return (
    <section className="container py-6 md:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 space-y-2">
          <h1 className="text-2xl font-bold md:text-3xl">সেরা পাঠক</h1>
          <p className="text-muted-foreground">
            সংবাদ পড়া, মন্তব্য আর প্রতিক্রিয়ায় পাওয়া পয়েন্টের ভিত্তিতে।
          </p>
        </header>

        {profiles.length ? (
          <ol className="news-list">
            {profiles.map((profile, index) => (
              <li
                key={profile._id}
                className="group relative flex items-center gap-3 md:gap-4"
              >
                <span className="text-muted-foreground w-7 shrink-0 text-center text-lg font-semibold">
                  {toBanglaNumber(index + 1)}
                </span>
                <Avatar name={profile.user.name} image={profile.user.image} />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/profile/${profile.user._id}`}
                    className="block truncate font-semibold group-hover:text-blue-900 after:absolute after:inset-0 dark:group-hover:text-blue-300"
                  >
                    {profile.user.name}
                  </Link>
                  <p className="text-muted-foreground truncate text-sm">
                    {getTopBadge(profile)?.name}
                  </p>
                </div>
                <p className="shrink-0 text-sm">
                  <span className="text-lg font-semibold">
                    {formatCount(profile.reputation_score)}
                  </span>{" "}
                  পয়েন্ট
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-muted-foreground py-10 text-center">
            এখনো কেউ পয়েন্ট পাননি।
          </p>
        )}
      </div>
    </section>
  );
};

export default LeaderboardPage;
