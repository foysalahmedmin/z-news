"use client";

import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import "@blocknote/core/fonts/inter.css";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import {
  createReactBlockSpec,
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from "@blocknote/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import FileSelectionModal from "@/components/modals/FileSelectionModal";
import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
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
import usePreference from "@/hooks/states/usePreference";
import { createFile, fetchFile } from "@/services/file.service";
import { parseYouTubeUrl } from "@/utils/youtubeUrlUtils";
import { File, Youtube } from "lucide-react";

// Create YouTube embed block spec
const youtubeEmbedBlock = createReactBlockSpec(
  {
    type: "youtubeEmbed",
    propSchema: {
      url: {
        default: "",
      },
    },
    content: "none",
  },
  {
    render: ({ block }) => {
      const url = (block.props as { url: string }).url;
      if (!url) {
        return (
          <div className="bg-muted/50 flex items-center justify-center rounded-lg border-2 border-dashed p-8">
            <div className="text-center">
              <Youtube className="text-muted-foreground mx-auto mb-2 h-12 w-12" />
              <p className="text-muted-foreground text-sm">
                No YouTube URL provided
              </p>
            </div>
          </div>
        );
      }

      const parsed = parseYouTubeUrl(url);
      if (!parsed.id) {
        return (
          <div className="bg-destructive/10 flex items-center justify-center rounded-lg border-2 border-dashed p-8">
            <p className="text-destructive text-sm">
              Invalid YouTube URL: {url}
            </p>
          </div>
        );
      }

      const embedUrl = `https://www.youtube.com/embed/${parsed.id}`;

      return (
        <div className="my-4">
          <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
            <iframe
              src={embedUrl}
              className="absolute top-0 left-0 h-full w-full rounded-lg"
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      );
    },
    // Reads a saved embed back into the block; without it, opening an article
    // in the editor and saving it would drop the video.
    parse: (el) => {
      if (el.tagName !== "IFRAME") return undefined;
      const url = el.getAttribute("src") || "";
      return parseYouTubeUrl(url).id ? { url } : undefined;
    },
    toExternalHTML: ({ block }) => {
      const { id } = parseYouTubeUrl((block.props as { url: string }).url);
      if (!id) return <div />;

      return (
        <div
          style={{
            position: "relative",
            paddingBottom: "56.25%",
            height: 0,
            overflow: "hidden",
            maxWidth: "100%",
            margin: "1rem 0",
          }}
        >
          <iframe
            src={`https://www.youtube.com/embed/${id}`}
            title="YouTube video"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
            }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      );
    },
  },
);

// Create schema with custom blocks
const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    youtubeEmbed: youtubeEmbedBlock,
  },
});

export interface RichTextEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  error?: string;
  initialContent?: any[];
  uploadFileCategory?: string;
  minHeight?: string;
}

const RichTextEditor = ({
  value,
  onChange,
  error,
  initialContent,
  uploadFileCategory = "news-content",
  minHeight = "350px",
}: RichTextEditorProps) => {
  const { preference } = usePreference();
  const [isFileModalOpen, setIsFileModalOpen] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [isYoutubeModalOpen, setIsYoutubeModalOpen] = useState(false);
  const isProgrammaticSyncRef = useRef(false);

  // Create editor
  const blockNoteEditor = useCreateBlockNote({
    schema,
    initialContent: initialContent || [
      {
        type: "paragraph",
        content: "",
      },
    ],
    domAttributes: {
      editor: {
        style: `min-height: ${minHeight}; padding-top: 1rem; padding-bottom: 1rem;`,
      },
    },
    // Upload file to backend and return URL
    uploadFile: async (file: File): Promise<string> => {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("category", uploadFileCategory);

        const response = await createFile(formData);

        if (response.data?.url) {
          return response.data.url;
        }

        throw new Error("File upload failed: No URL returned");
      } catch (error) {
        console.error("Error uploading file:", error);
        throw error;
      }
    },
  });

  /** Puts a block under the one the cursor was in when the dialog opened. */
  const insertAtCursor = (
    block: Parameters<typeof blockNoteEditor.insertBlocks>[0][number],
  ) =>
    blockNoteEditor.insertBlocks(
      [block],
      blockNoteEditor.getTextCursorPosition().block.id,
      "after",
    );

  const handleFileSelect = async (fileId: string) => {
    try {
      const { data: file } = await fetchFile(fileId);
      if (!file) return;

      const { url, name, caption = "" } = file;
      const kind = file.metadata?.file_type;
      if (kind === "image" || kind === "video") {
        insertAtCursor({ type: kind, props: { url, name, caption } });
      } else {
        insertAtCursor({
          type: "paragraph",
          content: [{ type: "link", href: url, content: name }],
        });
      }
    } catch {
      toast.error("The file could not be added. Try again.");
    }
  };

  const isYoutubeUrlWrong =
    !!youtubeUrl.trim() && !parseYouTubeUrl(youtubeUrl).id;

  const closeYoutubeModal = () => {
    setIsYoutubeModalOpen(false);
    setYoutubeUrl("");
  };

  const handleYoutubeEmbed = () => {
    insertAtCursor({ type: "youtubeEmbed", props: { url: youtubeUrl.trim() } });
    closeYoutubeModal();
  };

  const getCustomSlashMenuItems = () => [
    ...getDefaultReactSlashMenuItems(blockNoteEditor),
    {
      title: "File from the library",
      subtext: "A picture, video or document already uploaded",
      aliases: ["file", "library", "picture", "video"],
      group: "Z-News",
      icon: <File size={18} />,
      onItemClick: () => setIsFileModalOpen(true),
    },
    {
      title: "YouTube",
      subtext: "Embed a YouTube video",
      aliases: ["youtube", "video", "embed"],
      group: "Z-News",
      icon: <Youtube size={18} />,
      onItemClick: () => setIsYoutubeModalOpen(true),
    },
  ];

  // Sync value prop with editor
  useEffect(() => {
    if (value !== undefined) {
      blockNoteEditor
        .blocksToHTMLLossy(blockNoteEditor.document)
        .then((currentHtml) => {
          if (currentHtml !== value) {
            isProgrammaticSyncRef.current = true;
            blockNoteEditor.tryParseHTMLToBlocks(value).then((blocks) => {
              blockNoteEditor.replaceBlocks(blockNoteEditor.document, blocks);
              setTimeout(() => {
                isProgrammaticSyncRef.current = false;
              }, 100);
            });
          }
        });
    }
  }, [value, blockNoteEditor]);

  return (
    <>
      {/* On phones the drag handles take no room, so the text gets it. */}
      <div className="rounded-md border p-2 max-md:p-0 max-md:[&_.bn-editor]:px-3!">
        <BlockNoteView
          // Without a theme the editor follows the device.
          theme={
            preference.theme === "system"
              ? undefined
              : preference.theme === "dark"
                ? "dark"
                : "light"
          }
          editor={blockNoteEditor}
          slashMenu={false}
          onChange={() => {
            if (isProgrammaticSyncRef.current) {
              return;
            }
            blockNoteEditor
              .blocksToHTMLLossy(blockNoteEditor.document)
              .then((html) => {
                onChange?.(html);
              });
          }}
        >
          <SuggestionMenuController
            triggerCharacter="/"
            getItems={async (query: string) => {
              const allItems = getCustomSlashMenuItems();
              if (!query) return allItems;
              const lowerQuery = query.toLowerCase();
              return allItems.filter((item) => {
                const title = (item as any).title?.toLowerCase() || "";
                const subtext = (item as any).subtext?.toLowerCase() || "";
                const aliases = (item as any).aliases || [];
                return (
                  title.includes(lowerQuery) ||
                  subtext.includes(lowerQuery) ||
                  aliases.some((alias: string) =>
                    alias.toLowerCase().includes(lowerQuery),
                  )
                );
              });
            }}
            onItemClick={(item) => {
              if ((item as any).onItemClick) {
                (item as any).onItemClick();
              }
            }}
          />
        </BlockNoteView>
      </div>
      {error && <p className="text-destructive mt-1 text-sm">{error}</p>}

      <FileSelectionModal
        isOpen={isFileModalOpen}
        setIsOpen={setIsFileModalOpen}
        onChange={handleFileSelect}
        title="Choose a file"
      />

      <Modal
        isOpen={isYoutubeModalOpen}
        setIsOpen={(isOpen) => !isOpen && closeYoutubeModal()}
      >
        <ModalBackdrop>
          <ModalContent size="sm">
            <ModalHeader>
              <ModalTitle>Embed a YouTube video</ModalTitle>
              <ModalCloseTrigger onClick={closeYoutubeModal} />
            </ModalHeader>
            <ModalBody>
              <FormControlLabel htmlFor="youtube-embed">
                YouTube link
              </FormControlLabel>
              <FormControl
                id="youtube-embed"
                inputMode="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                aria-invalid={isYoutubeUrlWrong}
                onKeyDown={(e: React.KeyboardEvent) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (!isYoutubeUrlWrong) handleYoutubeEmbed();
                }}
              />
              {isYoutubeUrlWrong && (
                <FormControlError>This is not a YouTube link.</FormControlError>
              )}
            </ModalBody>
            <ModalFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeYoutubeModal}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleYoutubeEmbed}
                disabled={!youtubeUrl.trim() || isYoutubeUrlWrong}
              >
                Embed
              </Button>
            </ModalFooter>
          </ModalContent>
        </ModalBackdrop>
      </Modal>
    </>
  );
};

export default RichTextEditor;
