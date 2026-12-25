"use client";

import usePreference from "@/hooks/states/usePreference";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "লাইট" },
  { value: "dark", label: "ডার্ক" },
  { value: "system", label: "ডিভাইস অনুযায়ী" },
] as const;

const ThemeSwitch: React.FC<{ className?: string }> = ({ className }) => {
  const { preference, setTheme } = usePreference();
  // "semi-dark" only darkens the admin sidebar.
  const current = preference.theme === "semi-dark" ? "light" : preference.theme;

  return (
    <div
      role="group"
      aria-label="থিম"
      className={cn("bg-muted flex rounded-md p-1", className)}
    >
      {THEMES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => setTheme(value)}
          className={cn(
            "min-h-10 flex-1 cursor-pointer rounded px-2 text-sm whitespace-nowrap",
            current === value
              ? "bg-card text-card-foreground font-semibold shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

export default ThemeSwitch;
