"use client";

import { FormControl } from "@/components/ui/FormControl";
import { cn } from "@/lib/utils";

export type TSearchItem = { _id: string; title: string; note?: string };

type SearchListProps = {
  id: string;
  placeholder: string;
  search: string;
  onSearch: (value: string) => void;
  items: TSearchItem[];
  isLoading: boolean;
  /** Ids of the chosen items. */
  selected: string[];
  onToggle: (item: TSearchItem) => void;
  /** Whether more than one item can be chosen. */
  isMultiple?: boolean;
};

/** Finds records by name and lets the editor choose from what comes back. */
const SearchList: React.FC<SearchListProps> = ({
  id,
  placeholder,
  search,
  onSearch,
  items,
  isLoading,
  selected,
  onToggle,
  isMultiple = false,
}) => (
  <div className="border-input overflow-hidden rounded-md border">
    <FormControl
      type="search"
      id={id}
      variant="none"
      className="placeholder:text-muted-foreground focus-visible:ring-accent rounded-none border-b bg-transparent focus-visible:ring-1 focus-visible:outline-none focus-visible:ring-inset"
      placeholder={placeholder}
      value={search}
      onChange={(e) => onSearch(e.target.value)}
      // Enter searches; it does not send the form around it.
      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
    />
    <ul
      className={cn(
        "h-56 overflow-y-auto overscroll-contain transition-opacity",
        isLoading && "opacity-60",
      )}
      aria-busy={isLoading}
    >
      {items.map((item) => (
        <li key={item._id} className="border-b last:border-b-0">
          <label className="hover:bg-muted has-checked:bg-muted has-focus-visible:ring-accent flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm has-focus-visible:ring-1 has-focus-visible:ring-inset">
            <input
              type={isMultiple ? "checkbox" : "radio"}
              name={`${id}-item`}
              className="accent-accent size-5 shrink-0 outline-none"
              checked={selected.includes(item._id)}
              onChange={() => onToggle(item)}
            />
            <span className="min-w-0">
              <span className="line-clamp-2">{item.title}</span>
              {item.note && (
                <span className="text-muted-foreground block truncate text-xs">
                  {item.note}
                </span>
              )}
            </span>
          </label>
        </li>
      ))}
      {!items.length && (
        <li className="text-muted-foreground p-3 text-sm">
          {isLoading ? "Searching…" : "Nothing found."}
        </li>
      )}
    </ul>
  </div>
);

export default SearchList;
