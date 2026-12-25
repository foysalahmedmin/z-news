import {
  FormControlError,
  FormControlHelper,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { cn } from "@/lib/utils";

type FormFieldProps = React.PropsWithChildren<{
  /** The id of the control inside. */
  id: string;
  label: string;
  helper?: string;
  error?: string;
  className?: string;
}>;

/** A label, its control, and what to say about it. */
const FormField: React.FC<FormFieldProps> = ({
  id,
  label,
  helper,
  error,
  className,
  children,
}) => (
  <div className={cn("min-w-0", className)}>
    <FormControlLabel htmlFor={id}>{label}</FormControlLabel>
    {children}
    {error ? (
      <FormControlError>{error}</FormControlError>
    ) : (
      helper && <FormControlHelper>{helper}</FormControlHelper>
    )}
  </div>
);

export default FormField;
