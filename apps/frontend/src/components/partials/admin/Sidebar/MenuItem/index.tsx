"use client";

import { Badge } from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import usePreference from "@/hooks/states/usePreference";
import { cn } from "@/lib/utils";
import type { TProcessedMenu } from "@/types/route-menu.type";
import { Dot } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import { isPathActive } from "../utils";

type Props = {
  item: TProcessedMenu;
};

const MenuItem: React.FC<Props> = ({ item }) => {
  const { preference } = usePreference();
  const isCompact = preference.sidebar === "compact";
  const pathname = usePathname();
  const { menuType, name: label, path, badges } = item;

  if (menuType === "title") {
    return (
      <div className="text-muted-foreground flex h-9 items-center px-2 text-sm font-semibold uppercase lg:px-3">
        {isCompact && (
          <Dot className="hidden size-6 lg:block lg:group-hover/sidebar:hidden lg:group-has-focus-visible/sidebar:hidden" />
        )}
        <span
          className={cn(
            "whitespace-nowrap",
            isCompact &&
              "lg:hidden lg:group-hover/sidebar:block lg:group-has-focus-visible/sidebar:block",
          )}
        >
          {label}
        </span>
      </div>
    );
  }

  const isActive = isPathActive(pathname, path);

  return (
    <Link
      href={path || "/admin"}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "hover:bg-muted flex h-11 items-center gap-3 rounded-md px-2 tracking-wide transition-colors lg:px-3",
        isActive && "bg-accent/10 text-accent font-semibold",
      )}
    >
      {item.icon && (
        <Icon name={item.icon} strokeWidth={1.5} className="size-6 shrink-0" />
      )}
      <span className="flex-1 overflow-hidden whitespace-nowrap">{label}</span>
      {badges?.map((badge) => (
        <Badge key={badge}>{badge}</Badge>
      ))}
    </Link>
  );
};

export default MenuItem;
