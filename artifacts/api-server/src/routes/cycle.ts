import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, cycleDataTable, cycleEntriesTable } from "@workspace/db";
import { cycleEntrySchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { computeCycleSummary } from "../lib/cycle-calc";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Preserved legacy endpoint (backward compatibility)
router.post("/cycle", async (req, res) => {
  try {
    const { cycleDate } = req.body ?? {};
    if (!cycleDate || typeof cycleDate !== "string") {
      res.status(400).json({
        success: false,
        message: "Cycle date is required.",
      });
      return;
    }

    await db.insert(cycleDataTable).values({ cycleDate });
    res.json({
      success: true,
      message: "Cycle date saved successfully.",
    });
  } catch (error) {
    logger.error({ error }, "Cycle data error");
    res.status(500).json({
      success: false,
      message: "Failed to save cycle date.",
    });
  }
});

// Authenticated full CRUD cycle tracker API
router.get("/cycles", requireAuth, async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(cycleEntriesTable)
      .where(eq(cycleEntriesTable.userId, req.user!.id))
      .orderBy(desc(cycleEntriesTable.startDate));

    const summary = computeCycleSummary(entries);
    res.json({ success: true, entries, summary });
  } catch (err) {
    logger.error({ err }, "Fetch cycles error");
    res.status(500).json({ success: false, message: "Failed to load cycle history." });
  }
});

router.post("/cycles", requireAuth, async (req, res) => {
  try {
    const data = parseBody(cycleEntrySchema, req.body, res);
    if (!data) return;

    if (data.endDate && data.endDate < data.startDate) {
      res.status(400).json({
        success: false,
        message: "End date cannot be earlier than start date.",
      });
      return;
    }

    const [entry] = await db
      .insert(cycleEntriesTable)
      .values({
        userId: req.user!.id,
        startDate: data.startDate,
        endDate: data.endDate ?? null,
        flow: data.flow,
        mood: data.mood,
        symptoms: data.symptoms,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create cycle entry error");
    res.status(500).json({ success: false, message: "Failed to save cycle entry." });
  }
});

router.put("/cycles/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid entry ID." });
      return;
    }
    const data = parseBody(cycleEntrySchema, req.body, res);
    if (!data) return;

    if (data.endDate && data.endDate < data.startDate) {
      res.status(400).json({
        success: false,
        message: "End date cannot be earlier than start date.",
      });
      return;
    }

    const [entry] = await db
      .update(cycleEntriesTable)
      .set({
        startDate: data.startDate,
        endDate: data.endDate ?? null,
        flow: data.flow,
        mood: data.mood,
        symptoms: data.symptoms,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(cycleEntriesTable.id, id), eq(cycleEntriesTable.userId, req.user!.id)))
      .returning();

    if (!entry) {
      res.status(404).json({ success: false, message: "Cycle entry not found." });
      return;
    }

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Update cycle entry error");
    res.status(500).json({ success: false, message: "Failed to update cycle entry." });
  }
});

router.delete("/cycles/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid entry ID." });
      return;
    }

    const deleted = await db
      .delete(cycleEntriesTable)
      .where(and(eq(cycleEntriesTable.id, id), eq(cycleEntriesTable.userId, req.user!.id)))
      .returning({ id: cycleEntriesTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Cycle entry not found." });
      return;
    }

    res.json({ success: true, message: "Cycle entry deleted." });
  } catch (err) {
    logger.error({ err }, "Delete cycle entry error");
    res.status(500).json({ success: false, message: "Failed to delete cycle entry." });
  }
});

export default router;
