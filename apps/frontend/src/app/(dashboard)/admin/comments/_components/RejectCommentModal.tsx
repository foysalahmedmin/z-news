"use client";

import { Button } from "@/components/ui/Button";
import { FormControl, FormControlLabel } from "@/components/ui/FormControl";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseTrigger,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { useState } from "react";

type RejectCommentModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onReject: (reason?: string) => void;
};

/** Rejecting a reported comment can carry a reason, kept with the decision. */
const RejectCommentModal: React.FC<RejectCommentModalProps> = ({
  isOpen,
  onClose,
  onReject,
}) => {
  const [reason, setReason] = useState("");
  const close = () => {
    setReason("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} setIsOpen={(open) => !open && close()}>
      <ModalBackdrop>
        <ModalContent size="sm">
          <ModalHeader>
            <ModalTitle>Reject comment</ModalTitle>
            <ModalCloseTrigger onClick={close} />
          </ModalHeader>
          <ModalBody>
            <FormControlLabel htmlFor="reject-reason">
              Reason (optional)
            </FormControlLabel>
            <FormControl
              as="textarea"
              id="reject-reason"
              placeholder="Spam, harassment, off topic…"
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-24 py-2"
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onReject(reason.trim() || undefined);
                close();
              }}
            >
              Reject
            </Button>
          </ModalFooter>
        </ModalContent>
      </ModalBackdrop>
    </Modal>
  );
};

export default RejectCommentModal;
