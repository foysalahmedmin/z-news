"use client";

import { Button } from "@/components/ui/Button";
import useUser from "@/hooks/states/useUser";
import { cn } from "@/lib/utils";
import { fetchPollsByNews, votePoll } from "@/services/poll.service";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useId, useState } from "react";
import { toast } from "react-toastify";

type PollWidgetProps = {
  newsId?: string;
};

// `GET /api/poll/news/:newsId` never includes `has_voted` (only
// `GET /api/poll/:pollId` computes it, and only for authenticated
// requesters), so a local "already voted on this poll" flag is kept to
// survive refreshes for both guests and logged-in users.
const votedStorageKey = (pollId: string) => `z-news_poll_voted:${pollId}`;

const hasVotedLocally = (pollId: string): boolean => {
  try {
    return window.localStorage.getItem(votedStorageKey(pollId)) === "1";
  } catch {
    return false;
  }
};

const markVotedLocally = (pollId: string) => {
  try {
    window.localStorage.setItem(votedStorageKey(pollId), "1");
  } catch {
    // Private browsing / storage disabled -- vote still went through server-side.
  }
};

const PollWidget: React.FC<PollWidgetProps> = ({ newsId }) => {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const titleId = useId();
  const [selected, setSelected] = useState<number[]>([]);
  const [votedHere, setVotedHere] = useState(false);

  const queryKey = ["polls", "news", newsId];
  const { data } = useQuery({
    queryKey,
    queryFn: () => fetchPollsByNews(newsId!),
    enabled: !!newsId,
  });
  const poll = data?.data?.[0];
  const pollId = poll?._id;

  useEffect(() => {
    if (pollId) setVotedHere(hasVotedLocally(pollId));
  }, [pollId]);

  const { mutate: submitVote, isPending } = useMutation({
    mutationFn: () => votePoll(pollId!, { option_indices: selected }),
    onSuccess: () => {
      markVotedLocally(pollId!);
      setVotedHere(true);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => toast.error("ভোট দেওয়া যায়নি। আবার চেষ্টা করুন।"),
  });

  if (!poll) return null;

  const { status, options, results, allow_multiple_votes, max_votes } = poll;
  const hasVoted = !!poll.has_voted || votedHere;
  const canVote = status === "active" && !hasVoted;
  const showResults =
    hasVoted || status === "ended" || poll.show_results_before_vote;
  const needsSignIn = !user?.isAuthenticated && !poll.allow_anonymous;
  const limitReached = allow_multiple_votes && selected.length >= max_votes;

  const toggleOption = (index: number) =>
    setSelected((prev) => {
      if (!allow_multiple_votes) return [index];
      return prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index];
    });

  return (
    <section
      aria-labelledby={titleId}
      className="space-y-4 rounded-md border p-4 md:p-6 print:hidden"
    >
      <div>
        <h2 id={titleId} className="text-lg font-bold">
          {poll.title}
        </h2>
        {poll.description && (
          <p className="text-muted-foreground mt-1 text-sm">
            {poll.description}
          </p>
        )}
      </div>

      <ul className="space-y-2">
        {options.map(({ text }, index) => {
          const isSelected = selected.includes(index);
          const percent = Math.round(Number(results[index]?.percentage) || 0);
          const Row = canVote ? "label" : "div";

          return (
            <li key={index}>
              <Row
                className={cn(
                  "relative flex min-h-11 items-center gap-3 overflow-hidden rounded-md border px-3 py-2",
                  canVote && "hover:border-foreground cursor-pointer",
                  canVote && isSelected && "border-foreground",
                )}
              >
                {showResults && (
                  <span
                    aria-hidden
                    className="bg-muted absolute inset-y-0 start-0"
                    style={{ width: `${percent}%` }}
                  />
                )}
                {canVote && (
                  <input
                    type={allow_multiple_votes ? "checkbox" : "radio"}
                    name={`poll-${pollId}`}
                    checked={isSelected}
                    onChange={() => toggleOption(index)}
                    disabled={needsSignIn || (!isSelected && limitReached)}
                    className="accent-accent relative size-4 shrink-0"
                  />
                )}
                <span className="relative flex-1">{text}</span>
                {showResults && (
                  <span className="relative font-semibold">
                    {toBanglaNumber(percent)}%
                  </span>
                )}
              </Row>
            </li>
          );
        })}
      </ul>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {canVote && !needsSignIn && (
          <Button
            onClick={() => submitVote()}
            isLoading={isPending}
            disabled={!selected.length}
          >
            ভোট দিন
          </Button>
        )}
        {canVote && needsSignIn && <p>ভোট দিতে সাইন ইন করুন।</p>}
        {canVote && allow_multiple_votes && (
          <p>সর্বোচ্চ {toBanglaNumber(max_votes)}টি বেছে নিতে পারেন</p>
        )}
        {status === "scheduled" && <p>ভোট গ্রহণ এখনো শুরু হয়নি</p>}
        {status === "ended" && <p>ভোট গ্রহণ শেষ</p>}
        {showResults && <p>মোট ভোট {toBanglaNumber(poll.total_votes)}</p>}
        {hasVoted && <p>আপনি ভোট দিয়েছেন, ধন্যবাদ</p>}
      </div>
    </section>
  );
};

export default PollWidget;
