"use client";

import NewsCommentCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCommentCardSkeleton";
import { cn } from "@/lib/utils";
import { fetchThreadedComments } from "@/services/comment.service";
import { TNews } from "@/types/news.type";
import { formatCount } from "@/utils/formatCount";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, MessageCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

// Most readers never open the comments, so neither the list nor its code is
// loaded with the article.
const Comments = dynamic(() => import("./Comments"), {
  loading: () => <NewsCommentCardSkeleton />,
});

type NewsCommentSectionProps = {
  news: Partial<TNews>;
};

const NewsCommentSection: React.FC<NewsCommentSectionProps> = ({ news }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["comments", news._id],
    queryFn: () => fetchThreadedComments(news._id!),
    enabled: isOpen && !!news._id,
  });
  // meta.total counts all visible comments (top-level + replies).
  const total = data?.meta?.total ?? news.comments ?? 0;

  return (
    // Same columns as the article above.
    <section className="container grid grid-cols-1 gap-6 xl:grid-cols-12 print:hidden">
      <div className="mx-auto w-full max-w-3xl min-w-0 border-y xl:col-span-6 xl:col-start-4 xl:max-w-none">
        <h2 className="text-xl font-bold">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-controls="news-comments"
            className="flex w-full cursor-pointer items-center gap-2 py-4 text-start"
          >
            <MessageCircle size={20} />
            মন্তব্য ({formatCount(total)})
            <ChevronRight
              className={cn("ms-auto transition-transform", {
                "rotate-90": isOpen,
              })}
              size={20}
            />
          </button>
        </h2>

        <div id="news-comments">
          {isOpen && (
            <Comments
              newsId={news._id!}
              comments={data?.data || []}
              isLoading={isLoading}
              isError={isError}
              onChanged={refetch}
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default NewsCommentSection;
