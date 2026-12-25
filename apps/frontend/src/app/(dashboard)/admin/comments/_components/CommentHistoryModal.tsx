"use client";

import Loader from "@/components/partials/admin/Loader";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { formatTimeAgo } from "@/lib/utils";
import { fetchCommentHistory } from "@/services/admin-comment.service";
import { useQuery } from "@tanstack/react-query";

type CommentHistoryModalProps = {
  commentId: string | null;
  onClose: () => void;
};

/** What the comment says now and what it said before, newest first. */
const CommentHistoryModal: React.FC<CommentHistoryModalProps> = ({
  commentId,
  onClose,
}) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["comment-history", commentId],
    queryFn: () => fetchCommentHistory(commentId as string),
    enabled: !!commentId,
  });
  const history = data?.data;

  const versions = history
    ? [
        { content: history.current_content, edited_at: history.edited_at },
        ...[...(history.edit_history || [])].reverse(),
      ]
    : [];

  return (
    <Modal isOpen={!!commentId} setIsOpen={(open) => !open && onClose()}>
      <ModalBackdrop>
        <ModalContent size="base">
          <ModalHeader>
            <ModalTitle>Edit history</ModalTitle>
            <ModalCloseTrigger onClick={onClose} />
          </ModalHeader>
          <ModalBody className="max-h-[70vh] overflow-y-auto">
            {isLoading ? (
              <Loader />
            ) : isError ? (
              <p role="alert" className="py-10 text-center text-sm">
                The history could not be loaded.
              </p>
            ) : (
              <ol className="divide-y">
                {versions.map(({ content, edited_at }, index) => (
                  <li key={index} className="space-y-1 py-3 first:pt-0">
                    <p className="text-muted-foreground text-xs">
                      {index === 0 ? "Now" : "Before"}
                      {edited_at && `, edited ${formatTimeAgo(edited_at)}`}
                    </p>
                    <p className="text-sm leading-relaxed break-words whitespace-pre-line">
                      {content}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </ModalBody>
        </ModalContent>
      </ModalBackdrop>
    </Modal>
  );
};

export default CommentHistoryModal;
