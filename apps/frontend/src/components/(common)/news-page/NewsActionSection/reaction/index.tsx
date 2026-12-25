"use client";

import { cn } from "@/lib/utils";
import {
  createReaction,
  deleteReaction,
  fetchNewsReaction,
  updateReaction,
} from "@/services/reaction.service";
import { TNews } from "@/types/news.type";
import { TReaction } from "@/types/reaction.type";
import { formatCount } from "@/utils/formatCount";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

type ReactionProps = {
  news: Partial<TNews>;
};

const REACTIONS = [
  { type: "like", label: "ভালো লেগেছে", Icon: ThumbsUp },
  { type: "dislike", label: "ভালো লাগেনি", Icon: ThumbsDown },
] as const;

const Reaction: React.FC<ReactionProps> = ({ news }) => {
  const newsId = news._id;
  const [isLoading, setIsLoading] = useState(true);
  const [reaction, setReaction] = useState<Partial<TReaction>>({});
  const [counts, setCounts] = useState({
    like: news.likes || 0,
    dislike: news.dislikes || 0,
  });

  useEffect(() => {
    if (!newsId) return;
    fetchNewsReaction(newsId)
      .then(({ data, meta }) => {
        setCounts({
          like: Number(meta?.likes) || 0,
          dislike: Number(meta?.dislikes) || 0,
        });
        setReaction(data || {});
      })
      // The counts from the article itself stay on screen.
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [newsId]);

  const handleReaction = async (type: "like" | "dislike") => {
    if (!newsId) return;
    const previous = reaction.type as "like" | "dislike" | undefined;
    setIsLoading(true);

    try {
      if (!reaction._id) {
        const { data } = await createReaction({ news: newsId, type });
        setReaction(data || {});
      } else if (previous === type) {
        await deleteReaction(reaction._id);
        setReaction({});
      } else {
        await updateReaction(reaction._id, { type });
        setReaction({ ...reaction, type });
      }
      setCounts((prev) => {
        const next = { ...prev };
        if (previous) next[previous] = Math.max(next[previous] - 1, 0);
        if (previous !== type) next[type] += 1;
        return next;
      });
    } catch {
      toast.error("প্রতিক্রিয়া জানানো যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="divide-muted-foreground/25 bg-muted flex h-11 items-center divide-x rounded-md py-2 md:h-10">
      {REACTIONS.map(({ type, label, Icon }) => (
        <button
          key={type}
          type="button"
          disabled={isLoading}
          onClick={() => handleReaction(type)}
          aria-pressed={reaction.type === type}
          aria-label={`${label} (${formatCount(counts[type])})`}
          className="flex h-11 cursor-pointer items-center gap-1.5 px-3 md:h-10"
        >
          <Icon
            className={cn("size-5", { "fill-current": reaction.type === type })}
          />
          <span className="text-base leading-none">
            {formatCount(counts[type])}
          </span>
        </button>
      ))}
    </div>
  );
};

export default Reaction;
