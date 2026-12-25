import type { UseFormRegisterReturn } from "react-hook-form";

type CheckFieldProps = { label: string; field: UseFormRegisterReturn };

/** A yes-or-no setting in a form. */
const CheckField: React.FC<CheckFieldProps> = ({ label, field }) => (
  <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium md:min-h-0">
    <input type="checkbox" className="accent-accent size-5" {...field} />
    {label}
  </label>
);

export default CheckField;
