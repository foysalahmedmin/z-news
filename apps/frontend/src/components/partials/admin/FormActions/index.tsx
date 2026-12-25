import { Button, buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";

type FormActionsProps = {
  /** What the submit button does, e.g. "Save changes". */
  label: string;
  cancelUrl: string;
  isPending: boolean;
};

/** Cancel and save, at the end of an admin form. */
const FormActions: React.FC<FormActionsProps> = ({
  label,
  cancelUrl,
  isPending,
}) => (
  <div className="flex justify-end gap-3 border-t pt-4">
    <Link
      href={cancelUrl}
      className={cn(
        buttonVariants({ variant: "outline" }),
        "h-11 max-md:flex-1 md:h-10",
      )}
    >
      Cancel
    </Link>
    <Button
      type="submit"
      className="h-11 max-md:flex-1 md:h-10"
      isLoading={isPending}
    >
      {isPending ? "Saving…" : label}
    </Button>
  </div>
);

export default FormActions;
