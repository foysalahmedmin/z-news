import { cn } from "@/lib/utils";
import { TCategory } from "@/types/category.type";
import React from "react";
import Categories from "./Categories";
import NavigationLogo from "./Logo";
import Search from "./Search";

type NavigationProps = {
  className?: string;
  categories?: TCategory[];
};

const Navigation: React.FC<NavigationProps> = ({ className, categories }) => {
  return (
    <nav
      aria-label="বিভাগসমূহ"
      className={cn(
        "bg-card text-card-foreground sticky top-0 z-50 hidden shadow md:block print:hidden",
        className,
      )}
    >
      <div className="container flex h-14 items-center gap-4">
        <div className="w-20">
          <NavigationLogo />
        </div>
        <div className="min-w-0 flex-1">
          <Categories data={categories} />
        </div>
        <div className="flex w-20 items-center justify-end">
          <Search />
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
