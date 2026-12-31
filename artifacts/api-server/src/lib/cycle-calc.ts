import type { cycleEntriesTable } from "@workspace/db";

type CycleRow = typeof cycleEntriesTable.$inferSelect;

export interface CycleSummary {
  totalLogged: number;
  averageCycleLength: number | null;
  averagePeriodDuration: number | null;
  lastCycleStart: string | null;
  lastCycleEnd: string | null;
  currentCycleDay: number | null;
  estimatedPhase: "menstrual" | "follicular" | "ovulation" | "luteal" | null;
  estimatedNextPeriodDate: string | null;
  estimatedNextPeriodEnd: string | null;
  isEstimate: true;
  cycleLengths: Array<{ startDate: string; lengthDays: number }>;
}

function parseUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y || 1970, (m || 1) - 1, d || 1));
}

function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDays(a: string, b: string): number {
  const ms = parseUtcDate(b).getTime() - parseUtcDate(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseUtcDate(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return formatUtcDate(d);
}

export function computeCycleSummary(entries: CycleRow[], todayStr?: string): CycleSummary {
  const sorted = [...entries].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const today = todayStr || formatUtcDate(new Date());

  if (sorted.length === 0) {
    return {
      totalLogged: 0,
      averageCycleLength: null,
      averagePeriodDuration: null,
      lastCycleStart: null,
      lastCycleEnd: null,
      currentCycleDay: null,
      estimatedPhase: null,
      estimatedNextPeriodDate: null,
      estimatedNextPeriodEnd: null,
      isEstimate: true,
      cycleLengths: [],
    };
  }

  const cycleLengths: Array<{ startDate: string; lengthDays: number }> = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    const len = diffDays(prev.startDate, curr.startDate);
    if (len >= 15 && len <= 90) {
      cycleLengths.push({ startDate: curr.startDate, lengthDays: len });
    }
  }

  const averageCycleLength =
    cycleLengths.length > 0
      ? Math.round(
          cycleLengths.reduce((sum, item) => sum + item.lengthDays, 0) / cycleLengths.length,
        )
      : null;

  const durations = sorted
    .filter((e) => Boolean(e.endDate))
    .map((e) => diffDays(e.startDate, e.endDate!) + 1)
    .filter((d) => d >= 1 && d <= 20);

  const averagePeriodDuration =
    durations.length > 0
      ? Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length)
      : null;

  const latest = sorted[sorted.length - 1]!;
  const effectiveCycleLen = averageCycleLength ?? 28;
  const effectivePeriodLen = averagePeriodDuration ?? 5;

  const currentDayRaw = diffDays(latest.startDate, today) + 1;
  const currentCycleDay = currentDayRaw >= 1 ? currentDayRaw : null;

  let estimatedPhase: CycleSummary["estimatedPhase"] = null;
  if (currentCycleDay !== null && currentCycleDay <= effectiveCycleLen + 14) {
    const dayInCycle = ((currentCycleDay - 1) % effectiveCycleLen) + 1;
    const ovStart = Math.max(effectivePeriodLen + 1, effectiveCycleLen - 16);
    const ovEnd = Math.min(effectiveCycleLen - 2, effectiveCycleLen - 12);

    if (latest.endDate && today >= latest.startDate && today <= latest.endDate) {
      estimatedPhase = "menstrual";
    } else if (!latest.endDate && dayInCycle <= effectivePeriodLen) {
      estimatedPhase = "menstrual";
    } else if (dayInCycle < ovStart) {
      estimatedPhase = "follicular";
    } else if (dayInCycle <= ovEnd) {
      estimatedPhase = "ovulation";
    } else {
      estimatedPhase = "luteal";
    }
  }

  const estimatedNextPeriodDate = addDays(latest.startDate, effectiveCycleLen);
  const estimatedNextPeriodEnd = addDays(estimatedNextPeriodDate, effectivePeriodLen - 1);

  return {
    totalLogged: sorted.length,
    averageCycleLength,
    averagePeriodDuration,
    lastCycleStart: latest.startDate,
    lastCycleEnd: latest.endDate ?? null,
    currentCycleDay,
    estimatedPhase,
    estimatedNextPeriodDate,
    estimatedNextPeriodEnd,
    isEstimate: true,
    cycleLengths,
  };
}
