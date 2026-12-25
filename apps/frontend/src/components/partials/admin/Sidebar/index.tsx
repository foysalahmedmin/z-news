"use client";

import { ENV } from "@/config";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import React, { memo } from "react";
import useAdminMenu from "../hooks/useAdminMenu";
import MenuItem from "./MenuItem";

interface SidebarProps {
  className?: string;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = memo(({ className, onClose }) => {
  const { menus } = useAdminMenu();

  return (
    <div className={cn("flex h-full flex-col", className)}>
      {/* Header */}
      <header
        className={cn(
          "flex h-16 items-center justify-between border-b px-4 lg:h-20",
        )}
      >
        {/* Logo Section */}
        <div
          className={cn(
            "logo flex h-full min-w-0 items-center gap-4 px-2 lg:px-1",
          )}
        >
          <div
            className={cn(
              "logo-icon bg-muted size-8 flex-shrink-0 overflow-hidden rounded-md lg:size-10",
            )}
          >
            <img
              className="size-full rounded-md object-contain"
              src="/icon.png"
              alt="Z-News Logo"
              loading="lazy"
            />
          </div>
          <a
            href={ENV?.app_url || "/"}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "text-foreground logo-text inline-block font-bold tracking-wide",
              "overflow-hidden whitespace-nowrap opacity-100 transition-opacity duration-500",
            )}
          >
            Z NEWS
          </a>
        </div>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="hover:bg-muted -me-2 flex size-11 items-center justify-center rounded-md lg:hidden"
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
      </header>

      {/* Navigation Content */}
      <nav
        aria-label="Admin"
        className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4"
      >
        <div className="space-y-1">
          {menus.map((menu, i) => (
            <MenuItem key={i} item={menu} />
          ))}
        </div>
      </nav>
    </div>
  );
});

Sidebar.displayName = "Sidebar";

export default Sidebar;
