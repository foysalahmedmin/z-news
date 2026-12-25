import { ListRow } from "@/components/partials/admin/ListCard";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import { formatTimeAgo } from "@/lib/utils";
import type { TComment } from "@/types/admin-comment.type";
import { History, Pin, PinOff, Trash2 } from "lucide-react";
import Link from "next/link";

type CommentItemProps = {
  item: TComment;
  onApprove: () => void;
  onReject: () => void;
  onDelete: () => void;
  onHistory: () => void;
  onPin: () => void;
};

const CommentItem: React.FC<CommentItemProps> = ({
  item,
  onApprove,
  onReject,
  onDelete,
  onHistory,
  onPin,
}) => {
  const icon = (
    label: string,
    onClick: () => void,
    children: React.ReactNode,
    tone = "border-border",
  ) => (
    <Button
      variant="outline"
      size="sm"
      shape="icon"
      className={tone}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );

  return (
    <ListRow
      actions={
        <>
          {item.status !== "approved" && (
            <Button
              variant="outline"
              size="sm"
              className="border-border"
              onClick={onApprove}
            >
              Approve
            </Button>
          )}
          {item.status !== "rejected" && (
            <Button
              variant="outline"
              size="sm"
              className="border-border"
              onClick={onReject}
            >
              Reject
            </Button>
          )}
          {icon(
            item.is_pinned ? "Unpin" : "Pin to the top",
            onPin,
            item.is_pinned ? (
              <PinOff className="size-4" />
            ) : (
              <Pin className="size-4" />
            ),
          )}
          {item.is_edited &&
            icon("Edit history", onHistory, <History className="size-4" />)}
          {icon(
            "Delete",
            onDelete,
            <Trash2 className="size-4" />,
            "danger border-border",
          )}
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{item.name}</p>
        <StatusBadge status={item.status || "pending"} />
        {!!item.flagged_count && (
          <StatusBadge status="flagged">
            {item.flagged_count}{" "}
            {item.flagged_count === 1 ? "report" : "reports"}
          </StatusBadge>
        )}
        {item.is_pinned && <StatusBadge>Pinned</StatusBadge>}
      </div>
      <p className="text-base leading-relaxed break-words whitespace-pre-line">
        {item.content}
      </p>
      <p className="text-muted-foreground break-words">
        {formatTimeAgo(item.created_at)}
        {item.email && `, ${item.email}`}
      </p>
      {item.news?._id && (
        <Link
          href={`/admin/news-articles/${item.news._id}`}
          className="text-muted-foreground hover:text-foreground line-clamp-2 underline underline-offset-4"
        >
          {item.news.title}
        </Link>
      )}
    </ListRow>
  );
};

export default CommentItem;
