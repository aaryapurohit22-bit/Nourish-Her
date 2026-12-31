import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  db,
  cycleEntriesTable,
  symptomLogsTable,
  nutritionLogsTable,
  hydrationLogsTable,
  fitnessLogsTable,
  sleepLogsTable,
  remindersTable,
} from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { computeCycleSummary } from "../lib/cycle-calc";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function getCutoffDateStr(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days + 1);
  return d.toISOString().slice(0, 10);
}

router.get("/progress/summary", requireAuth, async (req, res) => {
  try {
    const rawDays = Number(req.query["days"] || 30);
    const days = [7, 30, 90].includes(rawDays) ? rawDays : 30;
    const cutoff = getCutoffDateStr(days);
    const today = new Date().toISOString().slice(0, 10);
    const userId = req.user!.id;

    const [cycles, symptoms, meals, hydration, fitness, sleep, reminders] = await Promise.all([
      db
        .select()
        .from(cycleEntriesTable)
        .where(eq(cycleEntriesTable.userId, userId))
        .orderBy(desc(cycleEntriesTable.startDate)),
      db
        .select()
        .from(symptomLogsTable)
        .where(eq(symptomLogsTable.userId, userId))
        .orderBy(desc(symptomLogsTable.logDate)),
      db
        .select()
        .from(nutritionLogsTable)
        .where(eq(nutritionLogsTable.userId, userId))
        .orderBy(desc(nutritionLogsTable.logDate)),
      db
        .select()
        .from(hydrationLogsTable)
        .where(eq(hydrationLogsTable.userId, userId))
        .orderBy(desc(hydrationLogsTable.logDate)),
      db
        .select()
        .from(fitnessLogsTable)
        .where(eq(fitnessLogsTable.userId, userId))
        .orderBy(desc(fitnessLogsTable.logDate)),
      db
        .select()
        .from(sleepLogsTable)
        .where(eq(sleepLogsTable.userId, userId))
        .orderBy(desc(sleepLogsTable.logDate)),
      db
        .select()
        .from(remindersTable)
        .where(eq(remindersTable.userId, userId)),
    ]);

    const cycleSummary = computeCycleSummary(cycles, today);
    const recentSymptoms = symptoms.filter((s) => s.logDate >= cutoff);
    const recentMeals = meals.filter((m) => m.logDate >= cutoff);
    const recentHydration = hydration.filter((h) => h.logDate >= cutoff);
    const recentFitness = fitness.filter((f) => f.logDate >= cutoff);
    const recentSleep = sleep.filter((s) => s.logDate >= cutoff);

    const todayHydration = hydration.find((h) => h.logDate === today)?.glasses ?? 0;
    const totalMovementMinutes = recentFitness.reduce((sum, f) => sum + f.durationMinutes, 0);
    const avgSleepMinutes =
      recentSleep.length > 0
        ? Math.round(recentSleep.reduce((sum, s) => sum + s.durationMinutes, 0) / recentSleep.length)
        : null;
    const avgSleepQuality =
      recentSleep.length > 0
        ? Number((recentSleep.reduce((sum, s) => sum + s.quality, 0) / recentSleep.length).toFixed(1))
        : null;
    const avgHydration =
      recentHydration.length > 0
        ? Number(
            (recentHydration.reduce((sum, h) => sum + h.glasses, 0) / recentHydration.length).toFixed(1),
          )
        : null;

    // Daily trend series for charts
    const daySet = new Set<string>();
    for (const s of recentSleep) daySet.add(s.logDate);
    for (const f of recentFitness) daySet.add(f.logDate);
    for (const h of recentHydration) daySet.add(h.logDate);
    for (const s of recentSymptoms) daySet.add(s.logDate);

    const sortedDates = [...daySet].sort();
    const dailyTrends = sortedDates.map((date) => ({
      date,
      sleepHours: (() => {
        const logs = recentSleep.filter((s) => s.logDate === date);
        if (logs.length === 0) return null;
        return Number((logs.reduce((a, b) => a + b.durationMinutes, 0) / logs.length / 60).toFixed(1));
      })(),
      sleepQuality: (() => {
        const logs = recentSleep.filter((s) => s.logDate === date);
        if (logs.length === 0) return null;
        return Number((logs.reduce((a, b) => a + b.quality, 0) / logs.length).toFixed(1));
      })(),
      movementMinutes: recentFitness
        .filter((f) => f.logDate === date)
        .reduce((a, b) => a + b.durationMinutes, 0),
      hydrationGlasses: recentHydration.find((h) => h.logDate === date)?.glasses ?? 0,
      symptomCount: recentSymptoms.filter((s) => s.logDate === date).length,
    }));

    const checkInDays = new Set<string>([
      ...recentSymptoms.map((x) => x.logDate),
      ...recentMeals.map((x) => x.logDate),
      ...recentFitness.map((x) => x.logDate),
      ...recentSleep.map((x) => x.logDate),
      ...recentHydration.filter((x) => x.glasses > 0).map((x) => x.logDate),
    ]).size;

    const latestMood =
      recentSymptoms.find((s) => s.mood)?.mood ||
      cycles.find((c) => c.mood)?.mood ||
      null;

    res.json({
      success: true,
      days,
      cycleSummary,
      todayHydration,
      latestMood,
      stats: {
        checkInDays,
        symptomCount: recentSymptoms.length,
        mealCount: recentMeals.length,
        movementSessions: recentFitness.length,
        totalMovementMinutes,
        sleepEntries: recentSleep.length,
        avgSleepMinutes,
        avgSleepQuality,
        avgHydration,
        activeReminders: reminders.filter((r) => r.enabled).length,
      },
      dailyTrends,
      upcomingReminders: reminders.filter((r) => r.enabled).slice(0, 4),
    });
  } catch (err) {
    logger.error({ err }, "Progress summary error");
    res.status(500).json({ success: false, message: "Failed to load wellness summary." });
  }
});

export default router;
