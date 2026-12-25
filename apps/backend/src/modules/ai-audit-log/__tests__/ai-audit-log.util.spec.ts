import { changesOf, flatten } from '../ai-audit-log.util';

describe('flatten', () => {
  it('joins nested keys and keeps lists and dates whole', () => {
    const at = new Date();
    expect(flatten({ a: { b: 1, c: ['x'] }, at })).toEqual({
      'a.b': 1,
      'a.c': ['x'],
      at,
    });
  });
});

describe('changesOf', () => {
  it('lists only the fields that really changed', () => {
    const before = {
      enabled: false,
      schedule: { times: ['00:00'], grace: 30 },
    };
    expect(
      changesOf(before, {
        enabled: false,
        schedule: { times: ['00:00', '12:00'] },
        paused_until: null,
      }),
    ).toEqual([
      { field: 'schedule.times', before: ['00:00'], after: ['00:00', '12:00'] },
    ]);
  });

  it('shows a removed value', () => {
    expect(changesOf({ note: 'a' }, { note: null })).toEqual([
      { field: 'note', before: 'a', after: null },
    ]);
  });
});
