"use client";

import { Button } from "@/components/ui/Button";
import { useClickOutside } from "@/hooks/ui/useClickOutside";
import { cn } from "@/lib/utils";
import { CalendarDays, ChevronDown } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

const Calendar = dynamic(() => import("./Calendar"), {
  loading: () => <div className="h-80" />,
});

const PRESETS = [
  { days: 7, label: "৭ দিন" },
  { days: 30, label: "৩০ দিন" },
  { days: 90, label: "৯০ দিন" },
];

// Days are the reader's own: "2026-12-25" <-> local midnight.
const toDate = (day?: string) =>
  day ? new Date(`${day}T00:00:00`) : undefined;
const toDay = (date?: Date) => date?.toLocaleDateString("en-CA") || "";

const getLabel = (from?: Date, to?: Date) => {
  if (!from && !to) return "সব তারিখ";

  const thisYear = new Date().getFullYear();
  const format = (date: Date) =>
    date.toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "numeric",
      year: date.getFullYear() === thisYear ? undefined : "2-digit",
    });
  if (!from) return `${format(to!)} পর্যন্ত`;
  if (!to) return `${format(from)} থেকে`;
  return +from === +to ? format(from) : `${format(from)} – ${format(to)}`;
};

type DateFilterProps = {
  from?: string;
  to?: string;
  onChange: (from: string, to: string) => void;
};

const DateFilter: React.FC<DateFilterProps> = ({ from, to, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setIsOpen(false));
  const range = { from: toDate(from), to: toDate(to) };

  const selectPreset = (days: number) => {
    const start = new Date();
    start.setDate(start.getDate() - days);
    onChange(toDay(start), toDay(new Date()));
    setIsOpen(false);
  };

  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="border-input bg-card flex h-11 w-full cursor-pointer items-center gap-2 rounded-md border px-3 text-start md:h-10 md:text-sm"
      >
        <CalendarDays size={16} className="shrink-0" />
        <span className="flex-1 truncate">
          {getLabel(range.from, range.to)}
        </span>
        <ChevronDown
          size={16}
          className={cn("shrink-0 transition-transform", {
            "rotate-180": isOpen,
          })}
        />
      </button>

      {isOpen && (
        <div className="bg-popover text-popover-foreground absolute start-0 top-full z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-md border p-4 shadow-md md:start-auto md:end-0">
          <div className="mb-3 flex gap-2 border-b pb-3">
            {PRESETS.map(({ days, label }) => (
              <Button
                key={days}
                className="foreground flex-1 px-2"
                variant="outline"
                onClick={() => selectPreset(days)}
              >
                গত {label}
              </Button>
            ))}
          </div>
          <Calendar
            selected={range}
            onSelect={(next) => onChange(toDay(next?.from), toDay(next?.to))}
          />
        </div>
      )}
    </div>
  );
};

export default DateFilter;
