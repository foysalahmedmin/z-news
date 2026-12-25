"use client";

import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import { TCategory } from "@/types/category.type";
import { TSearchQuery } from "@/types/news.type";
import debounce from "@/utils/debounce";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useTransition } from "react";
import DateFilter from "./DateFilter";

const renderCategoryOptions = (
  category: TCategory,
  prefix = "",
): React.ReactNode => [
  <option key={category._id} value={category._id}>
    {prefix + category.name}
  </option>,
  category.children?.map((child) =>
    renderCategoryOptions(child, `${prefix}-- `),
  ),
];

type OperationClientProps = {
  /** Filters in the URL. */
  query: TSearchQuery;
  categories: TCategory[];
  total: number;
};

const OperationClient: React.FC<OperationClientProps> = ({
  query,
  categories,
  total,
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Shows the new choice at once, while the results are still on their way.
  const [filters, setFilters] = useOptimistic(query);
  const inputRef = useRef<HTMLInputElement>(null);

  const update = (changes: TSearchQuery) =>
    startTransition(() => {
      const next = { ...filters, ...changes };
      setFilters(next);
      const params = Object.entries(next).filter(([, value]) => value);
      router.replace(
        params.length ? `/search?${new URLSearchParams(params)}` : "/search",
        { scroll: false },
      );
    });
  const updateSearch = debounce(
    (value: string) => update({ search: value.trim() }),
    500,
  );

  // The URL can also change without typing (Back, a link, "clear").
  useEffect(() => {
    const input = inputRef.current;
    if (input && document.activeElement !== input) {
      input.value = query.search || "";
    }
  }, [query.search]);

  const { sort = "", ...active } = filters;

  return (
    <>
      <div className="mb-3 flex h-10 items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">অনুসন্ধান</h1>
        {Object.values(active).some(Boolean) && (
          <Button
            className="foreground -me-4"
            variant="ghost"
            onClick={() =>
              update({
                search: "",
                category: "",
                published_at_gte: "",
                published_at_lte: "",
              })
            }
          >
            <X size={16} />
            ফিল্টার মুছুন
          </Button>
        )}
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          updateSearch.cancel();
          update({ search: inputRef.current?.value.trim() });
          // Closes the keyboard, so the results are visible on phones.
          inputRef.current?.blur();
        }}
        className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"
      >
        <div className="relative col-span-2">
          <Search
            size={18}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto"
          />
          <FormControl
            as="input"
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            className="ps-10"
            aria-label="সংবাদ খুঁজুন"
            placeholder="সংবাদ খুঁজুন..."
            defaultValue={query.search}
            onChange={(e) => updateSearch(e.target.value)}
          />
        </div>
        <DateFilter
          from={filters.published_at_gte}
          to={filters.published_at_lte}
          onChange={(from, to) =>
            update({ published_at_gte: from, published_at_lte: to })
          }
        />
        <FormControl
          as="select"
          aria-label="বিভাগ"
          value={filters.category || ""}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">সব বিভাগ</option>
          {categories.map((category) => renderCategoryOptions(category))}
        </FormControl>
      </form>

      <div className="mb-4 flex items-center justify-between gap-4 border-y py-2">
        <p aria-live="polite">
          {isPending ? (
            "খোঁজা হচ্ছে..."
          ) : (
            <>
              প্রাপ্ত ফলাফল:{" "}
              <span className="font-semibold">
                {total.toLocaleString("bn-BD")}
              </span>
            </>
          )}
        </p>
        <FormControl
          as="select"
          className="w-auto"
          aria-label="সাজানো"
          value={sort}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="">নতুন থেকে পুরোনো</option>
          <option value="published_at">পুরোনো থেকে নতুন</option>
        </FormControl>
      </div>
    </>
  );
};

export default OperationClient;
