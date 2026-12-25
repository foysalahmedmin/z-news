"use client";

import { ActiveLink } from "@/components/ui/ActiveLink";
import Icon from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { TCategory } from "@/types/category.type";
import { ChevronRight } from "lucide-react";
import React, { useState } from "react";

const MenuItem: React.FC<{ item: TCategory; isChild?: boolean }> = ({
  item,
  isChild = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const { name, slug, icon, children } = item;

  return (
    <li>
      <div className="flex items-center">
        <ActiveLink
          href={`/category/${slug}`}
          className="hover:bg-muted flex min-h-11 flex-1 items-center gap-3 rounded-md px-2"
          activeClassName="bg-muted font-bold"
        >
          {!isChild && (
            <span className="flex size-6 shrink-0 items-center justify-center">
              {icon && <Icon name={icon} strokeWidth={1.5} />}
            </span>
          )}
          {name}
        </ActiveLink>
        {!!children?.length && (
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label={`${name}: উপবিভাগ`}
            className="hover:bg-muted flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md"
          >
            <ChevronRight
              size={18}
              className={cn("transition-transform duration-200", {
                "rotate-90": isOpen,
              })}
            />
          </button>
        )}
      </div>

      {!!children?.length && (
        <div
          className={cn(
            "grid transition-[grid-template-rows,visibility] duration-200 ease-out",
            isOpen ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
          )}
        >
          <ul className="ms-5 min-h-0 overflow-hidden border-s ps-3">
            {children.map((child) => (
              <MenuItem key={child._id} item={child} isChild />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
};

export default MenuItem;
