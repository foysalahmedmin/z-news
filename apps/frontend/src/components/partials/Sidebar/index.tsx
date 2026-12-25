"use client";

import Icon from "@/components/ui/Icon";
import ThemeSwitch from "@/components/ui/ThemeSwitch";
import TodayDate from "@/components/ui/TodayDate";
import { SOCIALS } from "@/config";
import { cn } from "@/lib/utils";
import { TCategory } from "@/types/category.type";
import { X } from "lucide-react";
import Link from "next/link";
import React from "react";
import Logo from "../Logo";
import MenuItem from "./MenuItem";

interface SidebarProps {
  categories?: TCategory[];
  className?: string;
  onClose: () => void;
}

const LINKS = [
  { href: "/user", name: "আমার অ্যাকাউন্ট" },
  { href: "/reading-lists", name: "পাঠকদের পাঠতালিকা" },
  { href: "/leaderboard", name: "সেরা পাঠক" },
  { href: "/about", name: "আমাদের সম্পর্কে" },
  { href: "/contact", name: "যোগাযোগ" },
];

const Sidebar: React.FC<SidebarProps> = ({
  className,
  categories,
  onClose,
}) => {
  return (
    <div
      className={cn("flex h-full flex-col", className)}
      // The header outlives page changes, so following a link must close it.
      onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}
    >
      <div className="flex h-16 shrink-0 items-center gap-4 border-b ps-4 pe-2">
        <Logo />
        <div className="text-muted-foreground flex-1 text-xs">
          <TodayDate />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="মেনু বন্ধ করুন"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
        >
          <X size={22} />
        </button>
      </div>

      <nav
        aria-label="মেনু"
        className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-4"
      >
        <ul>
          {categories?.map((category) => (
            <MenuItem key={category._id} item={category} />
          ))}
        </ul>
        <ul className="mt-4 border-t pt-4">
          {LINKS.map(({ href, name }) => (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                className="hover:bg-muted flex min-h-11 items-center rounded-md px-2 text-sm"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <ThemeSwitch className="mx-2 mt-4" />
      </nav>

      <div className="flex h-16 shrink-0 items-center justify-center gap-2 border-t">
        {SOCIALS.map((social) => (
          <Link
            key={social.name}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={social.label}
            className="hover:bg-muted flex size-11 items-center justify-center rounded-md"
          >
            <Icon name={social.icon} className="size-5" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
