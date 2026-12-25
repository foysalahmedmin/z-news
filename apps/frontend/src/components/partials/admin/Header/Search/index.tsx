"use client";

import useAdminMenu from "@/components/partials/admin/hooks/useAdminMenu";
import { cn } from "@/lib/utils";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import React from "react";

const NEWS_PATH = "/admin/news-articles";

/** Searches the news articles; hidden from roles that can't open that page. */
const Search: React.FC = () => {
  const router = useRouter();
  const { menus } = useAdminMenu();
  const [isOpen, setIsOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  if (!menus.some(({ path }) => path === NEWS_PATH)) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const search = inputRef.current?.value.trim();
    setIsOpen(false);
    router.push(
      search ? `${NEWS_PATH}?search=${encodeURIComponent(search)}` : NEWS_PATH,
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          // The field is still hidden on this frame, so it can't take focus yet.
          if (!isOpen) setTimeout(() => inputRef.current?.focus());
        }}
        aria-label="Search news"
        aria-expanded={isOpen}
        className="flex size-11 cursor-pointer items-center justify-center md:hidden"
      >
        <SearchIcon className="size-6" />
      </button>

      <form
        role="search"
        onSubmit={handleSubmit}
        onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
        className={cn(
          "bg-card absolute inset-x-0 top-full border-b p-2 md:static md:block md:border-0 md:p-0",
          !isOpen && "hidden",
        )}
      >
        <div className="outline-accent flex h-11 items-center rounded-md border ps-2 focus-within:outline md:h-10 md:w-64 lg:w-80">
          <input
            ref={inputRef}
            className="h-full min-w-0 flex-1 px-2 outline-none"
            type="search"
            name="search"
            placeholder="Search news"
            aria-label="Search news"
          />
          <button
            type="submit"
            aria-label="Search"
            className="flex size-10 cursor-pointer items-center justify-center"
          >
            <SearchIcon className="size-5" />
          </button>
        </div>
      </form>
    </>
  );
};

export default Search;
