import FormField from "@/components/partials/admin/FormField";
import { FormControl } from "@/components/ui/FormControl";
import { ICON_NAMES } from "@/components/ui/Icon";
import type { UseFormRegisterReturn } from "react-hook-form";

/** The icon of a category or an event, by name. */
const IconField: React.FC<{ field: UseFormRegisterReturn }> = ({ field }) => (
  <FormField
    id="icon"
    label="Icon"
    helper="Pick one of the suggested names. Any other name shows no icon."
  >
    <FormControl
      id="icon"
      list="icon-names"
      placeholder="newspaper"
      {...field}
    />
    <datalist id="icon-names">
      {ICON_NAMES.map((name) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  </FormField>
);

export default IconField;
