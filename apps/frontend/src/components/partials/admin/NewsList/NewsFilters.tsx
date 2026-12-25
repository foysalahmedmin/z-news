"use client";

import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import { cn } from "@/lib/utils";
import type { TCategory } from "@/types/admin-category.type";
import type { TUser } from "@/types/admin-user.type";
import { SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";

export type TNewsFilters = {
  category?: string;
  author?: string;
  status?: string;
  is_featured?: string;
  published_at_gte?: string;
  published_at_lte?: string;
};

type NewsFiltersProps = {
  filters: TNewsFilters;
  onChange: (change: TNewsFilters) => void;
  categories: TCategory[];
  /** Left out where every article has the same author. */
  authors?: Pick<TUser, "_id" | "name">[];
};

const STATUSES = ["draft", "pending", "scheduled", "published", "archived"];

const flatten = (categories: TCategory[] = [], prefix = ""): string[][] =>
  categories.flatMap(({ _id, name, children }) => [
    [_id, prefix + name],
    ...flatten(children, `${prefix}– `),
  ]);

const NewsFilters: React.FC<NewsFiltersProps> = ({
  filters,
  onChange,
  categories,
  authors,
}) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const count = Object.values(filters).filter(Boolean).length;

  const select = (
    field: keyof TNewsFilters,
    label: string,
    options: string[][],
  ) => (
    <FormControl
      as="select"
      aria-label={label}
      value={filters[field] || ""}
      onChange={(e) => onChange({ [field]: e.target.value })}
    >
      <option value="">{label}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </FormControl>
  );

  const day = (
    field: "published_at_gte" | "published_at_lte",
    label: string,
  ) => (
    <label className="border-input bg-card focus-within:ring-accent flex h-11 min-w-0 items-center gap-2 rounded-md border px-3 focus-within:ring-1 max-md:col-span-2 md:h-10 md:text-sm">
      <span className="text-muted-foreground text-sm max-md:w-12">{label}</span>
      <input
        type="date"
        value={filters[field] || ""}
        onChange={(e) => onChange({ [field]: e.target.value })}
        className="min-w-0 flex-1 bg-transparent outline-none"
      />
    </label>
  );

  return (
    <>
      <Button
        variant="outline"
        className="border-border h-11 w-full md:hidden"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen(!isOpen)}
      >
        <SlidersHorizontal className="size-4" />
        Filters{count > 0 && ` (${count})`}
      </Button>
      <div
        id={id}
        className={cn(
          "grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3",
          !isOpen && "max-md:hidden",
        )}
      >
        {select("category", "All categories", flatten(categories))}
        {select(
          "status",
          "All statuses",
          STATUSES.map((s) => [s, s[0].toUpperCase() + s.slice(1)]),
        )}
        {authors &&
          select(
            "author",
            "All authors",
            authors.map(({ _id, name }) => [_id, name]),
          )}
        {select("is_featured", "Featured?", [
          ["true", "Featured"],
          ["false", "Not featured"],
        ])}
        {day("published_at_gte", "From")}
        {day("published_at_lte", "To")}
      </div>
    </>
  );
};

export default NewsFilters;
