"use client";

import NewsCommentCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCommentCardSkeleton";
import { Button } from "@/components/ui/Button";
import { TComment } from "@/types/comment.type";
import CommentCard from "./CommentCard";
import CommentForm from "./CommentForm";

type CommentsProps = {
  newsId: string;
  comments: TComment[];
  isLoading: boolean;
  isError: boolean;
  onChanged: () => void;
};

const Comments: React.FC<CommentsProps> = ({
  newsId,
  comments,
  isLoading,
  isError,
  onChanged,
}) => (
  <div className="space-y-6 pb-6">
    <CommentForm newsId={newsId} onSent={onChanged} />

    {isLoading ? (
      Array.from({ length: 3 }).map((_, index) => (
        <NewsCommentCardSkeleton key={index} />
      ))
    ) : isError ? (
      <div className="space-y-3 py-6 text-center">
        <p className="text-muted-foreground">মন্তব্য আনা যায়নি।</p>
        <Button variant="outline" onClick={onChanged}>
          আবার চেষ্টা করুন
        </Button>
      </div>
    ) : comments.length ? (
      <ul className="divide-y border-t">
        {comments.map((comment) => (
          <li key={comment._id} className="py-4">
            <CommentCard
              comment={comment}
              newsId={newsId}
              onChanged={onChanged}
            />
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-muted-foreground py-4 text-center">
        এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনিই করুন।
      </p>
    )}
  </div>
);

export default Comments;
