"use client";

import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { Check, Copy } from "lucide-react";
import React, { useState } from "react";
import {
  FacebookIcon,
  FacebookShareButton,
  LinkedinIcon,
  LinkedinShareButton,
  WhatsappIcon,
  WhatsappShareButton,
  XIcon,
  XShareButton,
} from "react-share";
import { toast } from "react-toastify";

const TARGETS = [
  { name: "Facebook", Button: FacebookShareButton, Icon: FacebookIcon },
  { name: "WhatsApp", Button: WhatsappShareButton, Icon: WhatsappIcon },
  { name: "X", Button: XShareButton, Icon: XIcon },
  { name: "LinkedIn", Button: LinkedinShareButton, Icon: LinkedinIcon },
];

type ShareModalProps = {
  url: string;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
};

const ShareModal: React.FC<ShareModalProps> = ({ url, isOpen, setIsOpen }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("লিংকটি কপি করা যায়নি।");
    }
  };

  return (
    <Modal isOpen={isOpen} setIsOpen={setIsOpen}>
      <ModalBackdrop>
        <ModalContent size="sm">
          <ModalHeader>
            <ModalTitle>সংবাদটি শেয়ার করুন</ModalTitle>
            <ModalCloseTrigger aria-label="বন্ধ করুন" size="sm" />
          </ModalHeader>
          <ModalBody className="space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {TARGETS.map(({ name, Button: ShareButton, Icon }) => (
                <ShareButton
                  key={name}
                  url={url}
                  aria-label={name}
                  title={name}
                >
                  <Icon size={44} round />
                </ShareButton>
              ))}
            </div>
            <div className="flex gap-2">
              <FormControl aria-label="সংবাদের লিংক" value={url} readOnly />
              <Button
                className="primary h-11 md:h-10"
                onClick={handleCopy}
                aria-label="লিংক কপি করুন"
              >
                {copied ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? "কপি হয়েছে" : "কপি"}
              </Button>
            </div>
          </ModalBody>
        </ModalContent>
      </ModalBackdrop>
    </Modal>
  );
};

export default ShareModal;
