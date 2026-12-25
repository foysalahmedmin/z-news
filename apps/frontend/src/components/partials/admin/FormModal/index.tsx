"use client";

import { Button } from "@/components/ui/Button";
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

type FormModalProps = React.PropsWithChildren<{
  title: string;
  /** What the submit button does, e.g. "Save changes". */
  label: string;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isPending: boolean;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
}>;

/** A short form in a dialog. The title and the buttons stay in view. */
const FormModal: React.FC<FormModalProps> = ({
  title,
  label,
  isOpen,
  setIsOpen,
  isPending,
  onSubmit,
  children,
}) => (
  <Modal isOpen={isOpen} setIsOpen={setIsOpen}>
    <ModalBackdrop>
      <ModalContent>
        <ModalHeader className="bg-card sticky top-0 z-10">
          <ModalTitle>{title}</ModalTitle>
          <ModalCloseTrigger />
        </ModalHeader>
        {/* Our own messages, not the browser bubbles. */}
        <form noValidate onSubmit={onSubmit}>
          <ModalBody className="grid gap-4">{children}</ModalBody>
          <ModalFooter className="bg-card sticky bottom-0 z-10">
            <Button
              type="button"
              variant="outline"
              className="h-11 max-md:flex-1 md:h-10"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 max-md:flex-1 md:h-10"
              isLoading={isPending}
            >
              {isPending ? "Saving…" : label}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </ModalBackdrop>
  </Modal>
);

export default FormModal;
