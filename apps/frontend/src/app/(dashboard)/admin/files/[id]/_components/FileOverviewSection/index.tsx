import DetailList from "@/components/partials/admin/DetailList";
import type { TFile } from "@/types/file.type";
import { formatDateEn } from "@/utils/formatDate";

export type TFileOverviewSectionProps = {
  file?: Partial<TFile>;
};

const FileOverviewSection: React.FC<TFileOverviewSectionProps> = ({ file }) => (
  <DetailList
    items={[
      ["Description", file?.description],
      ["Caption", file?.caption],
      ["Category", file?.category],
      ["Original name", file?.originalname],
      ["Stored as", file?.filename],
      ["Type", file?.mimetype],
      ["Added", formatDateEn(file?.created_at, true)],
      ["Updated", formatDateEn(file?.updated_at, true)],
      [
        "Address",
        file?.url && (
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all underline"
          >
            {file.url}
          </a>
        ),
      ],
      ["ID", file?._id],
    ]}
  />
);

export default FileOverviewSection;
