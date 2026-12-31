import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, fitnessLogsTable } from "@workspace/db";
import { fitnessLogSchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/fitness", requireAuth, async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(fitnessLogsTable)
      .where(eq(fitnessLogsTable.userId, req.user!.id))
      .orderBy(desc(fitnessLogsTable.logDate), desc(fitnessLogsTable.createdAt));

    const totalMinutes = entries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const totalSessions = entries.length;

    res.json({
      success: true,
      entries,
      summary: { totalMinutes, totalSessions },
    });
  } catch (err) {
    logger.error({ err }, "Fetch fitness error");
    res.status(500).json({ success: false, message: "Failed to load fitness logs." });
  }
});

router.post("/fitness", requireAuth, async (req, res) => {
  try {
    const data = parseBody(fitnessLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .insert(fitnessLogsTable)
      .values({
        userId: req.user!.id,
        logDate: data.logDate,
        activityType: data.activityType,
        title: data.title,
        durationMinutes: data.durationMinutes,
        intensity: data.intensity,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create fitness log error");
    res.status(500).json({ success: false, message: "Failed to save activity." });
  }
});

router.put("/fitness/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid activity ID." });
      return;
    }
    const data = parseBody(fitnessLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .update(fitnessLogsTable)
      .set({
        logDate: data.logDate,
        activityType: data.activityType,
        title: data.title,
        durationMinutes: data.durationMinutes,
        intensity: data.intensity,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(fitnessLogsTable.id, id), eq(fitnessLogsTable.userId, req.user!.id)))
      .returning();

    if (!entry) {
      res.status(404).json({ success: false, message: "Activity not found." });
      return;
    }

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Update fitness log error");
    res.status(500).json({ success: false, message: "Failed to update activity." });
  }
});

router.delete("/fitness/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid activity ID." });
      return;
    }

    const deleted = await db
      .delete(fitnessLogsTable)
      .where(and(eq(fitnessLogsTable.id, id), eq(fitnessLogsTable.userId, req.user!.id)))
      .returning({ id: fitnessLogsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Activity not found." });
      return;
    }

    res.json({ success: true, message: "Activity deleted." });
  } catch (err) {
    logger.error({ err }, "Delete fitness log error");
    res.status(500).json({ success: false, message: "Failed to delete activity." });
  }
});

export default router;
