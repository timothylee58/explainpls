// Global UTC windows protect the guest demo from unbounded paid operations.
// These are spending/availability controls, not per-user authentication.
export type BudgetKind = "transcript" | "speech" | "video" | "read";
export const limits = {
  transcript: { minute: 2, hour: 12, day: 30 },
  speech: { minute: 2, hour: 10, day: 20 },
  video: { minute: 1, hour: 2, day: 4 },
  read: { minute: 2, hour: 10, day: 30 },
} as const;

export type BudgetState = {
  hour: number;
  count: number;
  day?: number;
  dayCount?: number;
  minute?: number;
  minuteCount?: number;
};

export function advanceBudget(
  kind: BudgetKind,
  row: BudgetState | null,
  now: number,
) {
  const minute = Math.floor(now / 60000);
  const hour = Math.floor(now / 3600000);
  const day = Math.floor(now / 86400000);
  // Older hourly-only rows cannot establish today's cumulative spending.
  // Fail closed for that UTC day; new deployments have no legacy rows.
  if (
    row &&
    Math.floor(row.hour / 24) === day &&
    (row.day === undefined || row.dayCount === undefined)
  )
    return null;
  const count = row?.hour === hour ? row.count + 1 : 1;
  const dayCount = row?.day === day ? (row.dayCount ?? 0) + 1 : 1;
  const minuteCount = row?.minute === minute ? (row.minuteCount ?? 0) + 1 : 1;
  const limit = limits[kind];
  if (count > limit.hour || dayCount > limit.day || minuteCount > limit.minute)
    return null;
  return { hour, count, day, dayCount, minute, minuteCount };
}
