"use client";

import { ChevronDown } from "lucide-react";
import { useFormContext } from "react-hook-form";

import {
  Dropdown,
  DropdownContent,
  DropdownTrigger,
} from "@/components/ui/Dropdown";
import type { TCategoryOption } from "@/utils/flattenCategories";
import RemovableTag from "../RemovableTag";
import type { NewsFormData } from "../schema";

type AdditionalCategoriesInputProps = {
  options: TCategoryOption[];
};

const AdditionalCategoriesInput: React.FC<AdditionalCategoriesInputProps> = ({
  options,
}) => {
  const { setValue, watch } = useFormContext<NewsFormData>();
  const selected = watch("categories") || [];

  const toggle = (id: string) =>
    setValue(
      "categories",
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
      { shouldDirty: true },
    );

  return (
    <div>
      <p className="mb-1 text-sm font-medium">Additional categories</p>
      <Dropdown>
        <DropdownTrigger
          type="button"
          variant="outline"
          className="border-input bg-card text-foreground h-11 w-full justify-between text-base font-normal md:h-10 md:text-sm"
        >
          {selected.length > 0
            ? `${selected.length} selected`
            : "Select categories"}
          <ChevronDown className="size-4" />
        </DropdownTrigger>
        <DropdownContent className="max-h-80 w-full overflow-y-auto">
          {options.map(({ _id, name, depth }) => (
            <label
              key={_id}
              style={{ paddingInlineStart: 12 + depth * 20 }}
              className="hover:bg-muted flex min-h-11 cursor-pointer items-center gap-3 rounded pe-3 text-sm md:min-h-9"
            >
              <input
                type="checkbox"
                className="accent-accent size-4"
                checked={selected.includes(_id)}
                onChange={() => toggle(_id)}
              />
              {name}
            </label>
          ))}
        </DropdownContent>
      </Dropdown>
      {selected.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {selected.map((id) => (
            <RemovableTag key={id} onRemove={() => toggle(id)}>
              {options.find((option) => option._id === id)?.name || id}
            </RemovableTag>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdditionalCategoriesInput;
