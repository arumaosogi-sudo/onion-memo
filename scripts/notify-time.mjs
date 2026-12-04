// When a user's daily push is due. Pure, so it is tested (notify-time.test.mjs); used by notify.mjs.
export const NOTIFY_HOUR_DEFAULT = 8; // same default as src/lib/cloud.ts

/** The user's chosen hour (0–23, Bangkok time) from users/{uid}/private/settings, or the default. */
export const hourOf = (settings) =>
  Number.isInteger(settings?.notifyHour) && settings.notifyHour >= 0 && settings.notifyHour <= 23
    ? settings.notifyHour : NOTIFY_HOUR_DEFAULT;

/**
 * Due once a day, from the chosen hour on. GitHub's scheduler runs hours late or skips runs, so "only at that
 * exact hour" lost whole days; now any run after the hour sends, and lastNotified stops a second send that day.
 */
export const isDue = (settings, today, hour) => hour >= hourOf(settings) && settings?.lastNotified !== today;
