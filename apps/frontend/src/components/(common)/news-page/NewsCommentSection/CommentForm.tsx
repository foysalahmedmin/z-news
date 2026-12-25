"use client";

import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import useUser from "@/hooks/states/useUser";
import { createComment, createCommentReply } from "@/services/comment.service";
import { useMutation } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

type CommentFormProps = {
  newsId: string;
  /** Set to reply to that comment instead of the article. */
  parentId?: string;
  onSent: () => void;
  onCancel?: () => void;
};

const CommentForm: React.FC<CommentFormProps> = ({
  newsId,
  parentId,
  onSent,
  onCancel,
}) => {
  const { user } = useUser();
  const account = user?.isAuthenticated ? user.info : undefined;
  const formRef = useRef<HTMLFormElement>(null);

  // Loaded after a click, never on the server, so cookies are safe to read here.
  const [savedName] = useState(() => Cookies.get("guest_name") || "");
  const [savedEmail] = useState(() => Cookies.get("guest_email") || "");

  const { mutate, isPending } = useMutation({
    mutationFn: (payload: { name: string; email: string; content: string }) =>
      parentId
        ? createCommentReply(parentId, payload)
        : createComment({ news: newsId, ...payload }),
    onSuccess: ({ data }) => {
      toast.success(
        data?.status === "pending"
          ? "অনুমোদনের পর আপনার মন্তব্যটি দেখা যাবে।"
          : "আপনার মন্তব্যটি প্রকাশিত হয়েছে।",
      );
      const content = formRef.current?.elements.namedItem("content");
      if (content) (content as HTMLTextAreaElement).value = "";
      onSent();
    },
    onError: () =>
      toast.error("মন্তব্যটি পাঠানো যায়নি। একটু পর আবার চেষ্টা করুন।"),
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const content = String(form.get("content")).trim();
    const name = account?.name || String(form.get("name")).trim();
    const email = account?.email || String(form.get("email")).trim();
    if (!content || !name || !email) return;

    if (!account) {
      if (form.get("remember")) {
        Cookies.set("guest_name", name, { expires: 365 });
        Cookies.set("guest_email", email, { expires: 365 });
      } else {
        Cookies.remove("guest_name");
        Cookies.remove("guest_email");
      }
    }
    mutate({ name, email, content });
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
      <FormControl
        as="textarea"
        name="content"
        aria-label={parentId ? "আপনার উত্তর" : "আপনার মন্তব্য"}
        placeholder={parentId ? "উত্তর লিখুন" : "মন্তব্য লিখুন"}
        className="h-auto min-h-24 py-2 md:h-auto"
        maxLength={1000}
        autoFocus={!!parentId}
        required
      />
      {!account && (
        <div className="grid gap-3 md:grid-cols-2">
          <FormControl
            type="text"
            name="name"
            aria-label="আপনার নাম"
            placeholder="আপনার নাম"
            autoComplete="name"
            defaultValue={savedName}
            minLength={2}
            maxLength={50}
            required
          />
          <FormControl
            type="email"
            name="email"
            aria-label="আপনার ইমেইল (প্রকাশ করা হবে না)"
            placeholder="ইমেইল (প্রকাশ করা হবে না)"
            autoComplete="email"
            defaultValue={savedEmail}
            required
          />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {account ? (
          <p className="text-muted-foreground text-sm">
            {account.name} নামে প্রকাশিত হবে
          </p>
        ) : (
          <label className="text-muted-foreground flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="remember"
              defaultChecked={!!savedName}
              className="accent-accent size-4"
            />
            নাম ও ইমেইল মনে রাখুন
          </label>
        )}
        <div className="ms-auto flex gap-2">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              বাতিল
            </Button>
          )}
          <Button type="submit" isLoading={isPending}>
            {parentId ? "উত্তর দিন" : "মন্তব্য করুন"}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default CommentForm;
