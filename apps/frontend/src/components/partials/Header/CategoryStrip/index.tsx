"use client";

import { ActiveLink } from "@/components/ui/ActiveLink";
import { TCategory } from "@/types/category.type";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef } from "react";

// Phones: every section one swipe away instead of only in the menu.
const CategoryStrip: React.FC<{ categories?: TCategory[] }> = ({
  categories,
}) => {
  const ref = useRef<HTMLElement>(null);
  const pathname = usePathname();

  // Bring the current section into view.
  useEffect(() => {
    const strip = ref.current;
    const active = strip?.querySelector<HTMLElement>("[aria-current]");
    if (!strip || !active) return;
    strip.scrollLeft =
      active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  if (!categories?.length) return null;

  return (
    <nav
      ref={ref}
      aria-label="বিভাগসমূহ"
      className="bg-card scroll-x relative flex border-b px-2 md:hidden print:hidden"
    >
      {categories.map((category) => (
        <ActiveLink
          key={category._id}
          className="flex h-11 shrink-0 items-center px-2.5 text-[0.9375rem] font-semibold"
          activeClassName="shadow-[inset_0_-2px_0_currentColor]"
          href={`/category/${category.slug}`}
        >
          {category.name}
        </ActiveLink>
      ))}
    </nav>
  );
};

export default CategoryStrip;
