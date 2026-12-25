import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import type { TArticleVersion, TNews } from "@/types/admin-news.type";

type VersionDiffModalProps = {
  isOpen: boolean;
  onClose: () => void;
  version: TArticleVersion | null;
  currentNews: TNews;
};

const VersionDiffModal: React.FC<VersionDiffModalProps> = ({
  isOpen,
  onClose,
  version,
  currentNews,
}) => {
  if (!version) return null;

  const { title, sub_title, slug } = version.metadata_snapshot;
  const sides = [
    {
      label: `Version ${version.version_number}`,
      title,
      sub_title,
      slug,
      content: version.content_snapshot,
    },
    { label: "Now", ...currentNews },
  ];

  return (
    <Modal isOpen={isOpen} setIsOpen={onClose} size="xl">
      <ModalBackdrop>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>
              Version {version.version_number} and the current article
            </ModalTitle>
            <ModalCloseTrigger />
          </ModalHeader>

          <ModalBody className="grid gap-6 md:grid-cols-2">
            {sides.map((side) => (
              <section key={side.label} className="min-w-0">
                <h3 className="text-muted-foreground mb-2 border-b pb-2 text-sm">
                  {side.label}
                </h3>
                <p className="font-semibold">{side.title}</p>
                {side.sub_title && <p className="text-sm">{side.sub_title}</p>}
                <p className="text-muted-foreground mb-3 text-xs break-all">
                  {side.slug}
                </p>
                <div
                  className="prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: side.content }}
                />
              </section>
            ))}
          </ModalBody>
        </ModalContent>
      </ModalBackdrop>
    </Modal>
  );
};

export default VersionDiffModal;
