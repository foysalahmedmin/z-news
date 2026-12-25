"use client";

import { ActiveLink } from "@/components/ui/ActiveLink";
import { useClickOutside } from "@/hooks/ui/useClickOutside";
import { cn } from "@/lib/utils";
import { TCategory } from "@/types/category.type";
import { MoreHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import useMeasure from "react-use-measure";

const MORE_BUTTON_WIDTH = 96;

const CategoryItem = ({ category }: { category: TCategory }) => (
  <div className="px-2">
    <ActiveLink
      className="underline-effect foreground hover:underline-effect-active text-base font-semibold whitespace-nowrap uppercase transition-colors duration-200"
      activeClassName="underline-effect-active"
      href={`/category/${category.slug}`}
    >
      {category.name}
    </ActiveLink>
  </div>
);

const Categories = ({ data }: { data?: TCategory[] }) => {
  const [ref, bounds] = useMeasure();
  const measureRef = useRef<HTMLDivElement>(null);
  const [itemWidths, setItemWidths] = useState<number[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const closeDropdown = useCallback(() => setIsDropdownOpen(false), []);
  const dropdownRef = useClickOutside<HTMLDivElement>(closeDropdown);

  useEffect(() => {
    const measure = () =>
      setItemWidths(
        Array.from(
          measureRef.current?.children || [],
          (item) => (item as HTMLElement).offsetWidth,
        ),
      );

    measure();
    // Names measured in the fallback font are off; measure again once loaded.
    document.fonts.ready.then(measure);
  }, [data]);

  if (!data?.length) return null;

  // As many names as fit; the rest go under "আরও".
  const isMeasured = bounds.width > 0 && itemWidths.length > 0;
  const total = itemWidths.reduce((sum, width) => sum + width, 0);
  let visibleCount = data.length;
  if (isMeasured && total > bounds.width) {
    let used = MORE_BUTTON_WIDTH;
    visibleCount = itemWidths.findIndex(
      (width) => (used += width) > bounds.width,
    );
  }

  const visibleItems = data.slice(0, visibleCount);
  const hiddenItems = data.slice(visibleCount);

  return (
    <>
      <div
        ref={measureRef}
        className="pointer-events-none invisible fixed -top-full flex items-center"
        aria-hidden="true"
      >
        {data.map((category) => (
          <CategoryItem key={category._id} category={category} />
        ))}
      </div>

      <div
        ref={ref}
        className={cn("flex w-full items-center justify-center", {
          "overflow-hidden": !isMeasured,
        })}
      >
        {visibleItems.map((category) => (
          <CategoryItem key={category._id} category={category} />
        ))}

        {hiddenItems.length > 0 && (
          <div
            ref={dropdownRef}
            className="group relative w-24"
            onKeyDown={(e) => e.key === "Escape" && closeDropdown()}
          >
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              aria-expanded={isDropdownOpen}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-1 font-semibold whitespace-nowrap"
            >
              <MoreHorizontal size={16} />
              আরও
            </button>
            <div
              className={cn(
                "absolute end-0 top-full z-10 min-w-44 group-hover:block",
                !isDropdownOpen && "hidden",
              )}
            >
              <ul
                className="bg-card rounded border py-2 shadow"
                onClick={closeDropdown}
              >
                {hiddenItems.map((category) => (
                  <li key={category._id}>
                    <ActiveLink
                      className="hover:bg-muted block px-4 py-2 font-semibold whitespace-nowrap"
                      href={`/category/${category.slug}`}
                    >
                      {category.name}
                    </ActiveLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Categories;
