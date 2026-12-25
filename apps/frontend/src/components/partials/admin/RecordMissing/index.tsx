import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";

type RecordMissingProps = {
  /** "file", "article"… */
  name: string;
  listUrl: string;
  listLabel: string;
};

/** Stands in for a page whose record could not be loaded. */
const RecordMissing: React.FC<RecordMissingProps> = ({
  name,
  listUrl,
  listLabel,
}) => (
  <div role="alert" className="space-y-4 py-16 text-center">
    <p className="text-muted-foreground">
      This {name} could not be opened. It may have been deleted.
    </p>
    <Link href={listUrl} className={cn(buttonVariants({ variant: "outline" }))}>
      {listLabel}
    </Link>
  </div>
);

export default RecordMissing;
