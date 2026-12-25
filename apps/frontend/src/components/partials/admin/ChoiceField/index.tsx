"use client";

import { useId } from "react";

type ChoiceFieldProps<T extends string> = {
  label: string;
  options: readonly T[];
  value?: T;
  onChange: (value: T) => void;
};

/** A few named options side by side; one is chosen. */
const ChoiceField = <T extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceFieldProps<T>) => {
  const name = useId();

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="has-checked:border-accent has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-accent flex h-11 min-w-28 flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium capitalize has-focus-visible:ring-2 has-focus-visible:ring-offset-2 md:h-10"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export default ChoiceField;
