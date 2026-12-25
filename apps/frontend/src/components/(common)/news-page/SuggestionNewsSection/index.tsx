import { TNews } from "@/types/news.type";
import { formatCount } from "@/utils/formatCount";
import { Dot, Newspaper } from "lucide-react";
import Link from "next/link";

type SuggestionNewsProps = {
  data?: TNews[];
};

const SuggestionNews: React.FC<SuggestionNewsProps> = ({ data }) => {
  if (!data?.length) return null;

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-2">
        <Newspaper size={20} />
        <h2 className="text-xl font-bold">পড়তে পারেন</h2>
      </div>

      <ol className="space-y-2">
        {data.map((item, index) => (
          <li
            key={item._id}
            className="border-b pb-2 last:border-b-0 last:pb-0"
          >
            <Link
              href={`/news/${item.slug}`}
              className="group flex items-start gap-2"
            >
              <span className="bg-muted flex size-6 shrink-0 items-center justify-center rounded-full">
                {formatCount(index + 1)}
              </span>
              <h3 className="mb-[0.25em] text-[1.125em] leading-tight font-semibold group-hover:text-blue-900 dark:group-hover:text-blue-300">
                {item.sub_title && (
                  <>
                    <span className="text-red-700 dark:text-red-400">
                      {item.sub_title}
                    </span>{" "}
                    <Dot className="text-muted-foreground inline-block size-[1em]" />
                  </>
                )}
                {item.title}
              </h3>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default SuggestionNews;
