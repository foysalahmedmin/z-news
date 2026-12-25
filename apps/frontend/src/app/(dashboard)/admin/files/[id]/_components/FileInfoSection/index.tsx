import DetailHeader from "@/components/partials/admin/DetailHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TFile } from "@/types/file.type";
import { formatFileSize } from "@/utils/formatFileSize";
import { File, FileText, Image, Music, Video } from "lucide-react";

type FileInfoSectionProps = {
  file?: Partial<TFile>;
};

const ICONS: Record<string, typeof File> = {
  image: Image,
  video: Video,
  audio: Music,
  pdf: FileText,
  doc: FileText,
  txt: FileText,
};

const FileInfoSection: React.FC<FileInfoSectionProps> = ({ file }) => {
  const type = file?.metadata?.file_type || "";
  const Icon = ICONS[type] ?? File;

  return (
    <DetailHeader
      media={
        type === "image" && file?.url ? (
          <img
            src={file.url}
            alt=""
            className="size-24 shrink-0 rounded-md object-cover"
          />
        ) : (
          <span className="bg-muted text-muted-foreground flex size-24 shrink-0 items-center justify-center rounded-md">
            <Icon className="size-8" />
          </span>
        )
      }
      title={file?.name || "Untitled file"}
      meta={[
        type,
        formatFileSize(file?.size),
        file?.author && `Added by ${file.author.name || file.author.email}`,
      ]}
      badges={<StatusBadge status={file?.status} />}
    />
  );
};

export default FileInfoSection;
