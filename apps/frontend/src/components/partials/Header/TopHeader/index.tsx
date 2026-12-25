"use client";

import { ButtonMenu } from "@/components/buttons/ButtonMenu";
import Logo from "@/components/partials/Logo";
import Sidebar from "@/components/partials/Sidebar";
import { Drawer, DrawerBackdrop, DrawerContent } from "@/components/ui/Drawer";
import TodayDate from "@/components/ui/TodayDate";
import { cn } from "@/lib/utils";
import { TCategory } from "@/types/category.type";
import { Search, UserRound } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

type HeaderProps = {
  className?: string;
  categories?: TCategory[];
};

const TopHeader: React.FC<HeaderProps> = ({ className, categories }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <header
        className={cn(
          "bg-card text-card-foreground sticky top-0 z-50 shadow md:static md:z-auto md:shadow-none print:hidden",
          className,
        )}
      >
        <div className="container grid h-14 grid-cols-[1fr_auto_1fr] items-center md:h-16">
          <div className="flex items-center gap-2">
            <ButtonMenu
              isOpen={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            />
            <div className="hidden text-sm md:block">
              <TodayDate />
            </div>
          </div>
          <Logo className="text-lg md:text-xl" />
          <div className="-me-2.5 flex items-center justify-end">
            <Link
              href="/search"
              aria-label="সংবাদ খুঁজুন"
              className="flex size-11 items-center justify-center"
            >
              <Search size={22} />
            </Link>
            {/* Signed-out readers are sent to sign-in by src/proxy.ts. */}
            <Link
              href="/user"
              prefetch={false}
              aria-label="আমার অ্যাকাউন্ট"
              className="flex size-11 items-center justify-center"
            >
              <UserRound size={22} />
            </Link>
          </div>
        </div>
      </header>
      <Drawer isOpen={isMenuOpen} setIsOpen={setIsMenuOpen}>
        <DrawerBackdrop />
        <DrawerContent
          aria-label="মেনু"
          className="flex h-dvh w-80 max-w-[90vw] flex-col"
        >
          <Sidebar
            categories={categories}
            onClose={() => setIsMenuOpen(false)}
          />
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default TopHeader;
