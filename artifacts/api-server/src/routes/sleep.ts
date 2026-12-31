import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, sleepLogsTable } from "@workspace/db";
import { sleepLogSchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function computeDurationMinutes(sleepTime: string, wakeTime: string): number {
  const [sh, sm] = sleepTime.split(":").map(Number);
  const [wh, wm] = wakeTime.split(":").map(Number);
  const start = (sh || 0) * 60 + (sm || 0);
  const end = (wh || 0) * 60 + (wm || 0);
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

router.get("/sleep", requireAuth, async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(sleepLogsTable)
      .where(eq(sleepLogsTable.userId, req.user!.id))
      .orderBy(desc(sleepLogsTable.logDate), desc(sleepLogsTable.createdAt));

    const avgDurationMinutes =
      entries.length > 0
        ? Math.round(entries.reduce((sum, e) => sum + e.durationMinutes, 0) / entries.length)
        : null;
    const avgQuality =
      entries.length > 0
        ? Number((entries.reduce((sum, e) => sum + e.quality, 0) / entries.length).toFixed(1))
        : null;

    res.json({
      success: true,
      entries,
      summary: { totalEntries: entries.length, avgDurationMinutes, avgQuality },
    });
  } catch (err) {
    logger.error({ err }, "Fetch sleep logs error");
    res.status(500).json({ success: false, message: "Failed to load sleep entries." });
  }
});

router.post("/sleep", requireAuth, async (req, res) => {
  try {
    const data = parseBody(sleepLogSchema, req.body, res);
    if (!data) return;

    const durationMinutes = computeDurationMinutes(data.sleepTime, data.wakeTime);
    const [entry] = await db
      .insert(sleepLogsTable)
      .values({
        userId: req.user!.id,
        logDate: data.logDate,
        sleepTime: data.sleepTime,
        wakeTime: data.wakeTime,
        durationMinutes,
        quality: data.quality,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create sleep log error");
    res.status(500).json({ success: false, message: "Failed to save sleep entry." });
  }
});

router.put("/sleep/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid sleep entry ID." });
      return;
    }
    const data = parseBody(sleepLogSchema, req.body, res);
    if (!data) return;

    const durationMinutes = computeDurationMinutes(data.sleepTime, data.wakeTime);
    const [entry] = await db
      .update(sleepLogsTable)
      .set({
        logDate: data.logDate,
        sleepTime: data.sleepTime,
        wakeTime: data.wakeTime,
        durationMinutes,
        quality: data.quality,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(sleepLogsTable.id, id), eq(sleepLogsTable.userId, req.user!.id)))
      .returning();

    if (!entry) {
      res.status(404).json({ success: false, message: "Sleep entry not found." });
      return;
    }

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Update sleep log error");
    res.status(500).json({ success: false, message: "Failed to update sleep entry." });
  }
});

router.delete("/sleep/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid sleep entry ID." });
      return;
    }

    const deleted = await db
      .delete(sleepLogsTable)
      .where(and(eq(sleepLogsTable.id, id), eq(sleepLogsTable.userId, req.user!.id)))
      .returning({ id: sleepLogsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Sleep entry not found." });
      return;
    }

    res.json({ success: true, message: "Sleep entry deleted." });
  } catch (err) {
    logger.error({ err }, "Delete sleep log error");
    res.status(500).json({ success: false, message: "Failed to delete sleep entry." });
  }
});

export default router;
