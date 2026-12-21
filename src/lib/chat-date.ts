/**
 * WhatsApp / Messenger style day separators for chat threads.
 *
 * - Today, Yesterday
 * - Weekday name within the last week ("Monday")
 * - Month and day this year ("Nov 12")
 * - Full date for older years ("Nov 12, 2025")
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Local calendar day of a timestamp, used to decide where a new group starts. */
export function getChatDayKey(value?: string | Date | null): string {
  const d = toDate(value);
  return d ? startOfDay(d).toDateString() : "";
}

export function formatChatDayLabel(
  value?: string | Date | null,
  now: Date = new Date(),
): string {
  const d = toDate(value);
  if (!d) return "";

  // Round to whole days so daylight-saving shifts do not skew the difference.
  const diffDays = Math.round(
    (startOfDay(now).getTime() - startOfDay(d).getTime()) / DAY_MS,
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return d.toLocaleDateString("en-US", { weekday: "long" });
  }
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** True when `current` starts a new day compared with the message before it. */
export function isNewChatDay(
  current?: string | Date | null,
  previous?: string | Date | null,
): boolean {
  if (!previous) return true;
  return getChatDayKey(current) !== getChatDayKey(previous);
}
