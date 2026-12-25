import type { TReadingList } from "@/types/bookmark.type";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import Link from "next/link";

/** One row of a `news-list`. */
const ReadingListCard: React.FC<{ list: TReadingList }> = ({ list }) => (
  <Link href={`/reading-lists/${list._id}`} className="group block space-y-1">
    <h3 className="text-lg leading-snug font-semibold group-hover:text-blue-900 dark:group-hover:text-blue-300">
      {list.name}
    </h3>
    {list.description && (
      <p className="text-muted-foreground line-clamp-2 text-sm">
        {list.description}
      </p>
    )}
    <div className="text-muted-foreground meta-line text-[0.8125rem]">
      <span>{toBanglaNumber(list.bookmarks.length)}টি সংবাদ</span>
      {typeof list.user === "object" && <span>{list.user?.name}</span>}
      {!list.is_public && <span>ব্যক্তিগত</span>}
    </div>
  </Link>
);

export default ReadingListCard;
