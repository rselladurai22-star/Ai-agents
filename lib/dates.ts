import { daysBetween } from "./learning";

/** "today", "tomorrow", "in 3 days (Fri 5 Mar)". Days are plain dates, so they are formatted without a time zone. */
export function when(day: string, today: string) {
  const n = daysBetween(today, day);
  if (n < 0) return `${-n} ${n === -1 ? "day" : "days"} ago`;
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  return `in ${n} days (${date})`;
}
