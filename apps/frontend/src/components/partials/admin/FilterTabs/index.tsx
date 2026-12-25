import { cn } from "@/lib/utils";

type FilterTabsProps<T extends string> = {
  /** What is being filtered, for screen readers. */
  label: string;
  options: readonly (readonly [value: T, label: string])[];
  value: T;
  onChange: (value: T) => void;
};

/** A row of filters above a list; it scrolls sideways on phones. */
const FilterTabs = <T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterTabsProps<T>) => (
  <div
    role="group"
    aria-label={label}
    className="scroll-x -mx-(--card-pad) flex gap-2 px-(--card-pad) py-1"
  >
    {options.map(([option, name]) => (
      <button
        key={option}
        type="button"
        aria-pressed={option === value}
        onClick={() => onChange(option)}
        className={cn(
          "h-10 shrink-0 cursor-pointer rounded-md border px-4 text-sm transition-colors md:h-9",
          option === value
            ? "border-accent bg-accent text-accent-foreground"
            : "hover:bg-muted",
        )}
      >
        {name}
      </button>
    ))}
  </div>
);

export default FilterTabs;
