import type { TUserProfile } from "@/types/user-profile.type";
import { formatCount } from "@/utils/formatCount";

const STATS = [
  { key: "reputation_score", label: "পয়েন্ট" },
  { key: "articles_read", label: "পড়েছেন" },
  { key: "total_comments", label: "মন্তব্য" },
  { key: "total_reactions", label: "প্রতিক্রিয়া" },
  { key: "reading_streak", label: "টানা দিন" },
] as const;

/** Without a profile yet the row keeps its place. */
const ReaderStats: React.FC<{ profile?: TUserProfile }> = ({ profile }) => (
  <dl className="grid grid-cols-5 border-y py-4 text-center">
    {STATS.map(({ key, label }) => (
      <div key={key} className="flex flex-col-reverse">
        <dt className="text-muted-foreground text-xs md:text-sm">{label}</dt>
        <dd className="text-lg font-semibold md:text-xl">
          {profile ? formatCount(profile[key]) : "–"}
        </dd>
      </div>
    ))}
  </dl>
);

export default ReaderStats;
