import { TAiSchedule } from './ai.type';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export type TAiSlot = {
  slot_key: string;
  day_key: string;
  time: string;
  at: Date;
};

type TTimes = Pick<TAiSchedule, 'timezone' | 'times'>;

const formatters = new Map<string, Intl.DateTimeFormat>();

const formatter = (timezone: string) => {
  let format = formatters.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatters.set(timezone, format);
  }
  return format;
};

// The clock on the wall in that timezone, written as if it were UTC (whole minutes).
const wallClock = (at: number, timezone: string): number => {
  const parts = Object.fromEntries(
    formatter(timezone)
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  );
  return Date.parse(
    `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}Z`,
  );
};

const addDays = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00Z`) + days * DAY).toISOString().slice(0, 10);

export const isTimezone = (timezone: string): boolean => {
  try {
    formatter(timezone);
    return true;
  } catch {
    return false;
  }
};

// The local calendar date of a moment, e.g. '2026-11-16'.
export const dayKey = (at: Date, timezone: string): string =>
  new Date(wallClock(at.getTime(), timezone)).toISOString().slice(0, 10);

// The moment a local time happens. When clocks are put forward a skipped time moves to the
// next minute that exists; when they are put back a repeated time means the first one.
const toInstant = (day: string, time: string, timezone: string): Date => {
  const wanted = Date.parse(`${day}T${time}Z`);
  for (let late = 0; late <= 3 * 60; late++) {
    const wall = wanted + late * MINUTE;
    for (const near of [wall - DAY, wall + DAY]) {
      const at = wall - (wallClock(near, timezone) - near);
      if (wallClock(at, timezone) === wall) return new Date(at);
    }
  }
  throw new Error(`No such local time: ${day} ${time} in ${timezone}`);
};

const slotsOf = (days: string[], { times, timezone }: TTimes): TAiSlot[] =>
  days
    .flatMap((day) =>
      times.map((time) => ({
        slot_key: `${day}T${time}@${timezone}`,
        day_key: day,
        time,
        at: toInstant(day, time, timezone),
      })),
    )
    .sort((a, b) => a.at.getTime() - b.at.getTime());

// Slots after `after` up to and including `until`, oldest first, at most 24 hours back.
export const dueSlots = (
  schedule: TTimes,
  after: Date,
  until: Date,
): TAiSlot[] => {
  const today = dayKey(until, schedule.timezone);
  const from = Math.max(after.getTime(), until.getTime() - DAY);
  return slotsOf([addDays(today, -1), today], schedule).filter(
    ({ at }) => at.getTime() > from && at <= until,
  );
};

export const nextSlots = (
  schedule: TTimes,
  now: Date,
  count: number,
): TAiSlot[] => {
  if (!schedule.times.length) return [];
  const today = dayKey(now, schedule.timezone);
  const days = Array.from({ length: count + 1 }, (_, i) => addDays(today, i));
  return slotsOf(days, schedule)
    .filter(({ at }) => at > now)
    .slice(0, count);
};

// Smallest distance in minutes between two times of the day, around midnight included.
export const smallestGap = (times: string[]): number => {
  if (times.length < 2) return 24 * 60;
  const minutes = times
    .map((time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)))
    .sort((a, b) => a - b);
  return Math.min(
    ...minutes.map((minute, i) =>
      i ? minute - minutes[i - 1] : minute + 24 * 60 - minutes.at(-1)!,
    ),
  );
};
