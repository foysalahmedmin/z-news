"use client";

import useIsScrolled from "@/hooks/ui/useIsScrolled";
import { cn } from "@/lib/utils";
import { Search as SearchIcon } from "lucide-react";
import Link from "next/link";

const Search = () => (
  <Link
    href="/search"
    aria-label="সংবাদ খুঁজুন"
    className={cn(
      "-me-2.5 flex size-11 items-center justify-center transition-all duration-300",
      !useIsScrolled(64) && "invisible scale-0 opacity-0",
    )}
  >
    <SearchIcon size={22} />
  </Link>
);

export default Search;
