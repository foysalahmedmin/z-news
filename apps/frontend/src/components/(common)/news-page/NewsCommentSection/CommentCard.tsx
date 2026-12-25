"use client";

import Avatar from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import useUser from "@/hooks/states/useUser";
import useAlert from "@/hooks/ui/useAlert";
import { cn } from "@/lib/utils";
import {
  addCommentReaction,
  deleteComment,
  flagComment,
  updateComment,
} from "@/services/comment.service";
import { TComment } from "@/types/comment.type";
import { formatCount } from "@/utils/formatCount";
import { formatDate } from "@/utils/formatDate";
import { useMutation } from "@tanstack/react-query";
import {
  CircleX,
  Lightbulb,
  Pin,
  Smile,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import CommentForm from "./CommentForm";

const REACTIONS = [
  { type: "like", label: "পছন্দ", Icon: ThumbsUp },
  { type: "dislike", label: "অপছন্দ", Icon: ThumbsDown },
  { type: "insightful", label: "তথ্যবহুল", Icon: Lightbulb },
  { type: "funny", label: "মজার", Icon: Smile },
  { type: "disagree", label: "একমত নই", Icon: CircleX },
] as const;

const TEXT_BUTTON =
  "text-muted-foreground hover:text-foreground min-h-10 cursor-pointer px-2 text-sm font-semibold disabled:opacity-50";

type CommentCardProps = {
  comment: TComment;
  newsId: string;
  onChanged: () => void;
};

const CommentCard: React.FC<CommentCardProps> = ({
  comment,
  newsId,
  onChanged,
}) => {
  const { _id, name, content, user, replies, reaction_counts } = comment;
  const level = comment.thread_level || 0;

  const confirm = useAlert();
  const pathname = usePathname();
  const { user: viewer } = useUser();
  const [mode, setMode] = useState<"view" | "edit" | "reply">("view");

  const { mutate: run, isPending } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => {
      setMode("view");
      onChanged();
    },
    onError: () => toast.error("কাজটি করা যায়নি। আবার চেষ্টা করুন।"),
  });

  // Reacting, replying and reporting need an account.
  const withAccount = (action: () => void) => () => {
    if (viewer?.isAuthenticated) return action();
    toast.info(
      <Link href={`/auth/sign-in?redirect=${encodeURIComponent(pathname)}`}>
        এর জন্য <span className="font-semibold underline">সাইন ইন করুন</span>
      </Link>,
    );
  };

  const handleDelete = async () => {
    const isConfirmed = await confirm({
      title: "মন্তব্যটি মুছে ফেলবেন?",
      message: "একবার মুছলে আর ফিরিয়ে আনা যাবে না।",
      confirmText: "মুছে ফেলুন",
      cancelText: "বাতিল",
    });
    if (isConfirmed) run(() => deleteComment(_id));
  };

  const handleReport = async () => {
    const isConfirmed = await confirm({
      title: "মন্তব্যটি রিপোর্ট করবেন?",
      message: "আমাদের সম্পাদকেরা মন্তব্যটি যাচাই করবেন।",
      confirmText: "রিপোর্ট করুন",
      cancelText: "বাতিল",
    });
    if (!isConfirmed) return;
    run(async () => {
      await flagComment(_id, "Reported by user");
      toast.success("ধন্যবাদ, আপনার রিপোর্টটি পেয়েছি।");
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("content")).trim();
    if (text) run(() => updateComment(_id, { content: text }));
  };

  return (
    <div>
      <div className="flex items-start gap-3">
        <Avatar name={name} image={user?.image} size={32} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold">
              {name}
              {comment.is_owner && " (আপনি)"}
            </span>
            <span className="text-muted-foreground text-sm">
              {formatDate(comment.created_at)}
              {comment.is_edited && ", সম্পাদিত"}
            </span>
            {comment.is_pinned && (
              <span className="text-muted-foreground flex items-center gap-1 text-sm">
                <Pin size={13} fill="currentColor" /> পিন করা
              </span>
            )}
          </div>

          {mode === "edit" ? (
            <form onSubmit={handleEdit} className="mt-2 space-y-2">
              <FormControl
                as="textarea"
                name="content"
                aria-label="মন্তব্য সম্পাদনা"
                className="h-auto min-h-24 py-2 md:h-auto"
                defaultValue={content}
                maxLength={1000}
                autoFocus
                required
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMode("view")}
                >
                  বাতিল
                </Button>
                <Button type="submit" isLoading={isPending}>
                  আপডেট করুন
                </Button>
              </div>
            </form>
          ) : (
            <>
              <p className="mt-1 leading-relaxed wrap-break-word whitespace-pre-wrap">
                {content
                  .split(/(@\w+)/g)
                  .map((part, index) =>
                    part.startsWith("@") ? (
                      <strong key={index}>{part}</strong>
                    ) : (
                      part
                    ),
                  )}
              </p>
              <div className="-ms-2 mt-1 flex flex-wrap items-center">
                {REACTIONS.map(({ type, label, Icon }) => (
                  <button
                    key={type}
                    type="button"
                    disabled={isPending}
                    onClick={withAccount(() =>
                      run(() => addCommentReaction(_id, type)),
                    )}
                    aria-label={`${label} (${formatCount(reaction_counts?.[type] || 0)})`}
                    title={label}
                    className={cn(
                      TEXT_BUTTON,
                      "flex min-w-9 items-center justify-center gap-1 font-normal",
                    )}
                  >
                    <Icon size={16} />
                    {!!reaction_counts?.[type] &&
                      formatCount(reaction_counts[type])}
                  </button>
                ))}
                {level === 0 && (
                  <button
                    type="button"
                    className={TEXT_BUTTON}
                    onClick={withAccount(() => setMode("reply"))}
                  >
                    উত্তর দিন
                  </button>
                )}
                {/* Backend rule: owners may edit/delete their comments at any time. */}
                {comment.is_owner ? (
                  <>
                    <button
                      type="button"
                      className={TEXT_BUTTON}
                      onClick={() => setMode("edit")}
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      className={TEXT_BUTTON}
                      disabled={isPending}
                      onClick={handleDelete}
                    >
                      মুছুন
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={TEXT_BUTTON}
                    disabled={isPending}
                    onClick={withAccount(handleReport)}
                  >
                    রিপোর্ট
                  </button>
                )}
              </div>
              {mode === "reply" && (
                <div className="mt-2">
                  <CommentForm
                    newsId={newsId}
                    parentId={_id}
                    onCancel={() => setMode("view")}
                    onSent={() => {
                      setMode("view");
                      onChanged();
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {!!replies?.length && (
        <ul
          className={cn(
            "mt-4 space-y-4",
            // Deep threads stop indenting on phones, where width is scarce.
            level < 2 ? "ms-4 border-s ps-4" : "md:ms-4 md:border-s md:ps-4",
          )}
        >
          {replies.map((reply) => (
            <li key={reply._id}>
              <CommentCard
                comment={reply}
                newsId={newsId}
                onChanged={onChanged}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CommentCard;
