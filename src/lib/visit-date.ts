export function comorosCalendarDate(now = new Date()) {
  const comorosTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return new Date(Date.UTC(comorosTime.getUTCFullYear(), comorosTime.getUTCMonth(), comorosTime.getUTCDate()));
}

export function comorosDateDaysAgo(now: Date, daysAgo: number) {
  const date = comorosCalendarDate(now);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date;
}