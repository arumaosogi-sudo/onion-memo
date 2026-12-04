import { describe, expect, it } from 'vitest';
import { hourOf, isDue } from './notify-time.mjs';

describe('daily push timing', () => {
  it('defaults to 08 and ignores bad values', () => {
    expect(hourOf(undefined)).toBe(8);
    expect(hourOf({ notifyHour: 0 })).toBe(0);
    expect(hourOf({ notifyHour: 24 })).toBe(8);
    expect(hourOf({ notifyHour: '9' })).toBe(8);
  });
  it('is due from the chosen hour on, once a day', () => {
    const s = { notifyHour: 9 };
    expect(isDue(s, '2026-12-04', 8)).toBe(false); // too early
    expect(isDue(s, '2026-12-04', 9)).toBe(true); // on time
    expect(isDue(s, '2026-12-04', 15)).toBe(true); // run came late: still sends
    expect(isDue({ ...s, lastNotified: '2026-12-04' }, '2026-12-04', 15)).toBe(false); // already sent today
    expect(isDue({ ...s, lastNotified: '2026-12-03' }, '2026-12-04', 9)).toBe(true); // new day
    expect(isDue(undefined, '2026-12-04', 8)).toBe(true); // no settings: default 08
  });
});
