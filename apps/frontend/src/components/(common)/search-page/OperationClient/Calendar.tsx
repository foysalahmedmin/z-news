"use client";

import { DayPicker } from "react-day-picker";
import type { DateRange } from "react-day-picker";
import { bn } from "react-day-picker/locale/bn";
import "react-day-picker/style.css";

type CalendarProps = {
  selected: Partial<DateRange>;
  onSelect: (range?: DateRange) => void;
};

const Calendar: React.FC<CalendarProps> = ({ selected, onSelect }) => (
  <DayPicker
    mode="range"
    locale={bn}
    numerals="beng"
    selected={selected.from ? (selected as DateRange) : undefined}
    defaultMonth={selected.to || selected.from}
    onSelect={onSelect}
    disabled={{ after: new Date() }}
    // Inline: the library's own stylesheet would override utility classes.
    style={
      {
        "--rdp-accent-color": "var(--primary)",
        "--rdp-accent-background-color": "var(--muted)",
        "--rdp-range_start-color": "var(--primary-foreground)",
        "--rdp-range_end-color": "var(--primary-foreground)",
        "--rdp-day-width": "2.5rem",
        "--rdp-day-height": "2.5rem",
        "--rdp-day_button-width": "2.5rem",
        "--rdp-day_button-height": "2.5rem",
      } as React.CSSProperties
    }
  />
);

export default Calendar;
