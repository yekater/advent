export function isDayOpen(day: number, now: Date, year: number) {
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}` >= `${year}-12-${String(day).padStart(2, "0")}`;
}
