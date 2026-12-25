import { TAiSourceHealth } from '../domain/ai.type';
import { isSourceDue, nextHealth } from '../domain/source.util';
import { detectLanguage, ledeOf } from '../domain/text.util';
import { isAllowedHost, normalizeUrl } from '../domain/url.util';

describe('normalizeUrl', () => {
  it.each([
    [
      'HTTPS://Example.com:443/News/1/?utm_source=x&b=2&a=1&fbclid=9#top',
      'https://example.com/News/1?a=1&b=2',
    ],
    ['https://example.com/a?outputType=amp', 'https://example.com/a'],
    ['https://example.com/', 'https://example.com/'],
    ['/story/2', 'https://example.com/story/2'],
    [
      'https://উদাহরণ.বাংলা/ক',
      'https://xn--d5b6ci4b4b3a.xn--54b7fta0cc/%E0%A6%95',
    ],
    ['https://example.com/%e0%a6%95', 'https://example.com/%E0%A6%95'],
  ])('%s', (raw, expected) => {
    expect(normalizeUrl(raw, 'https://example.com/feed')).toBe(expected);
  });

  it('allows a host and its subdomains only', () => {
    const allowed = ['example.com'];
    expect(isAllowedHost('https://www.example.com/a', allowed)).toBe(true);
    expect(isAllowedHost('https://notexample.com/a', allowed)).toBe(false);
    expect(isAllowedHost('https://example.com.evil.org/', allowed)).toBe(false);
  });
});

describe('text', () => {
  it('recognises Bangla with English names in it', () => {
    expect(detectLanguage('ঢাকায় Google ও Microsoft কার্যালয়')).toBe('bn');
    expect(detectLanguage('Dhaka traffic today')).toBe('en');
    expect(detectLanguage('12:30')).toBe('other');
  });

  it('cuts the lede at three paragraphs and 300 words', () => {
    expect(ledeOf(['a', 'b', 'c', 'd'])).toBe('a b c');
    expect(ledeOf([Array(400).fill('w').join(' ')]).split(' ')).toHaveLength(
      300,
    );
  });
});

describe('sources', () => {
  const now = new Date('2026-12-25T06:00:00Z');
  const fresh: TAiSourceHealth = {
    status: 'unchecked',
    consecutive_failures: 0,
    consecutive_denials: 0,
  };
  const failed = { status: 'failed' as const, added: 0, error: 'HTTP 500' };

  it('runs in its own slots only, and always in a manual run', () => {
    const times = ['08:00', '12:00'];
    const noon = { schedule_slots: ['12:00'] };
    expect(isSourceDue({ schedule_slots: [] }, times, '08:00')).toBe(true);
    expect(isSourceDue(noon, times, '08:00')).toBe(false);
    expect(isSourceDue(noon, times, '12:00')).toBe(true);
    // Run by hand, and after its only time was taken out of the schedule.
    expect(isSourceDue(noon, times)).toBe(true);
    expect(isSourceDue(noon, ['08:00'], '08:00')).toBe(true);
  });

  it('turns failing after three failed runs and recovers at once', () => {
    let health = fresh;
    const seen = [1, 2, 3].map(() => {
      health = nextHealth(health, failed, false, now);
      return health.status;
    });
    expect(seen).toEqual(['degraded', 'degraded', 'failing']);
    expect(health).toMatchObject({
      last_error: 'HTTP 500',
      last_error_at: now,
    });
    expect(
      nextHealth(health, { status: 'ok', added: 2 }, false, now),
    ).toMatchObject({ status: 'ok', consecutive_failures: 0 });
  });

  it('turns blocked when the outlet refuses us three runs in a row', () => {
    let health = fresh;
    for (let i = 0; i < 3; i++) health = nextHealth(health, failed, true, now);
    expect(health.status).toBe('blocked');
  });

  it('is degraded when nothing new came for two days', () => {
    const quiet = { ...fresh, last_new_item_at: new Date('2026-12-22T00:00Z') };
    expect(
      nextHealth(quiet, { status: 'ok', added: 0 }, false, now).status,
    ).toBe('degraded');
  });
});
