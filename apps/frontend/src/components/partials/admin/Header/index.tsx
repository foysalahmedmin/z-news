"use client";

import { Button } from "@/components/ui/Button";
import usePreference from "@/hooks/states/usePreference";
import { cn } from "@/lib/utils";
import { AlignLeft, AlignRight, Menu, MoveLeft, MoveRight } from "lucide-react";
import React, { memo } from "react";
import Settings from "../Setting";
import Notification from "./Notification";
import Profile from "./Profile";
import Search from "./Search";

interface HeaderProps {
  className?: string;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
}

const Header: React.FC<HeaderProps> = memo(
  ({ className, isMobileOpen, onToggleMobile }) => {
    const { preference, toggleSidebar } = usePreference();
    const isRtl = preference.direction === "rtl";
    const isCompact = preference.sidebar === "compact";

    const getDesktopIcon = () => {
      if (isCompact) {
        return isRtl ? <MoveLeft /> : <MoveRight />;
      }
      return isRtl ? (
        <AlignRight className="size-6" />
      ) : (
        <AlignLeft className="size-6" />
      );
    };

    return (
      <header
        className={cn(
          "sticky top-0 z-30 flex items-center justify-between gap-2 px-4 lg:px-6",
          "bg-card h-16 lg:h-20",
          "border-border border-b",
          className,
        )}
      >
        {/* Desktop Sidebar Toggle */}
        <Button
          onClick={toggleSidebar}
          aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
          shape="icon"
          size="none"
          variant="none"
          className="-ms-2.5 hidden size-11 lg:inline-flex"
        >
          {getDesktopIcon()}
        </Button>

        {/* Mobile Menu Toggle */}
        <Button
          onClick={onToggleMobile}
          shape="icon"
          size="none"
          variant="none"
          className="-ms-2.5 size-11 lg:hidden"
          aria-label="Open menu"
          aria-expanded={isMobileOpen}
        >
          <Menu className="size-6" />
        </Button>

        <div className="flex items-center lg:gap-2">
          <Search />
          <Settings />
          <Notification />
          <Profile />
        </div>
      </header>
    );
  },
);

Header.displayName = "Header";

export default Header;
