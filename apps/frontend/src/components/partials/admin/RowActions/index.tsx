import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { Edit, Eye, Globe, Trash } from "lucide-react";
import Link from "next/link";

type RowActionsProps = {
  /** The public page, opened in a new tab. */
  siteUrl?: string;
  viewUrl?: string;
  editUrl?: string;
  onEdit?: () => void;
  onDelete?: () => void;
};

const look = (tone?: string) =>
  cn(
    buttonVariants({ variant: "outline", size: "sm", shape: "icon" }),
    "border-border",
    tone,
  );

/** The icon buttons at the end of a table row. */
const RowActions: React.FC<RowActionsProps> = ({
  siteUrl,
  viewUrl,
  editUrl,
  onEdit,
  onDelete,
}) => (
  <div className="flex items-center gap-2 md:justify-end">
    {siteUrl && (
      <a
        href={siteUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View on site"
        title="View on site"
        className={look()}
      >
        <Globe className="size-4" />
      </a>
    )}
    {viewUrl && (
      <Link
        href={viewUrl}
        aria-label="Details"
        title="Details"
        className={look()}
      >
        <Eye className="size-4" />
      </Link>
    )}
    {editUrl && (
      <Link href={editUrl} aria-label="Edit" title="Edit" className={look()}>
        <Edit className="size-4" />
      </Link>
    )}
    {onEdit && (
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit"
        title="Edit"
        className={look()}
      >
        <Edit className="size-4" />
      </button>
    )}
    {onDelete && (
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete"
        title="Delete"
        className={look("danger")}
      >
        <Trash className="size-4" />
      </button>
    )}
  </div>
);

export default RowActions;
