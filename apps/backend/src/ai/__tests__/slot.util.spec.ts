import { dayKey, dueSlots, nextSlots, smallestGap } from '../domain/slot.util';

const dhaka = { timezone: 'Asia/Dhaka', times: ['12:00', '23:30', '00:00'] };
const keys = (slots: { slot_key: string }[]) => slots.map((s) => s.slot_key);

describe('slots', () => {
  it('reads the local date, not the UTC date', () => {
    expect(dayKey(new Date('2026-11-16T18:30:00Z'), 'Asia/Dhaka')).toBe(
      '2026-11-17',
    );
  });

  it('keeps the date of its scheduled time when it starts after midnight', () => {
    // 23:30 in Dhaka is 17:30 UTC; the tick comes at 00:10 local time.
    const due = dueSlots(
      dhaka,
      new Date('2026-11-16T17:00:00Z'),
      new Date('2026-11-16T18:10:00Z'),
    );
    expect(due).toMatchObject([
      {
        slot_key: '2026-11-16T23:30@Asia/Dhaka',
        day_key: '2026-11-16',
        at: new Date('2026-11-16T17:30:00Z'),
      },
      { slot_key: '2026-11-17T00:00@Asia/Dhaka', day_key: '2026-11-17' },
    ]);
  });

  it('includes the end, excludes the start and looks back 24 hours at most', () => {
    const noon = new Date('2026-11-16T06:00:00Z');
    expect(keys(dueSlots(dhaka, new Date(0), noon))).toEqual([
      '2026-11-15T23:30@Asia/Dhaka',
      '2026-11-16T00:00@Asia/Dhaka',
      '2026-11-16T12:00@Asia/Dhaka',
    ]);
    expect(dueSlots(dhaka, noon, new Date('2026-11-16T06:00:05Z'))).toEqual([]);
  });

  it('moves a time skipped by daylight saving to the next valid minute', () => {
    const [slot] = nextSlots(
      { timezone: 'America/New_York', times: ['02:30'] },
      new Date('2026-03-08T05:30:00Z'),
      1,
    );
    expect(slot).toMatchObject({
      slot_key: '2026-03-08T02:30@America/New_York',
      at: new Date('2026-03-08T07:00:00Z'), // 03:00 EDT
    });
  });

  it('fires a repeated local time once, the first time', () => {
    const due = dueSlots(
      { timezone: 'America/New_York', times: ['01:30'] },
      new Date('2026-11-01T04:00:00Z'),
      new Date('2026-11-01T12:00:00Z'),
    );
    expect(due.map((s) => s.at)).toEqual([new Date('2026-11-01T05:30:00Z')]);
  });

  it('lists the next times in order', () => {
    expect(keys(nextSlots(dhaka, new Date('2026-11-16T07:00:00Z'), 3))).toEqual(
      [
        '2026-11-16T23:30@Asia/Dhaka',
        '2026-11-17T00:00@Asia/Dhaka',
        '2026-11-17T12:00@Asia/Dhaka',
      ],
    );
    expect(nextSlots({ ...dhaka, times: [] }, new Date(), 3)).toEqual([]);
  });

  it('measures the gap around midnight too', () => {
    expect(smallestGap(['00:00', '12:00'])).toBe(720);
    expect(smallestGap(['23:45', '00:15', '12:00'])).toBe(30);
    expect(smallestGap(['08:00'])).toBe(1440);
  });
});
