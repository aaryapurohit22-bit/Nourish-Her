import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, nutritionLogsTable, hydrationLogsTable } from "@workspace/db";
import { nutritionLogSchema, hydrationLogSchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/nutrition/meals", requireAuth, async (req, res) => {
  try {
    const dateFilter = typeof req.query["date"] === "string" ? req.query["date"] : "";
    const whereClause =
      dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)
        ? and(
            eq(nutritionLogsTable.userId, req.user!.id),
            eq(nutritionLogsTable.logDate, dateFilter),
          )
        : eq(nutritionLogsTable.userId, req.user!.id);

    const entries = await db
      .select()
      .from(nutritionLogsTable)
      .where(whereClause)
      .orderBy(desc(nutritionLogsTable.logDate), desc(nutritionLogsTable.createdAt));

    res.json({ success: true, entries });
  } catch (err) {
    logger.error({ err }, "Fetch meals error");
    res.status(500).json({ success: false, message: "Failed to load meal logs." });
  }
});

router.post("/nutrition/meals", requireAuth, async (req, res) => {
  try {
    const data = parseBody(nutritionLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .insert(nutritionLogsTable)
      .values({
        userId: req.user!.id,
        logDate: data.logDate,
        mealType: data.mealType,
        title: data.title,
        description: data.description,
        isVegetarian: data.isVegetarian,
        tags: data.tags,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create meal error");
    res.status(500).json({ success: false, message: "Failed to save meal entry." });
  }
});

router.put("/nutrition/meals/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid meal ID." });
      return;
    }
    const data = parseBody(nutritionLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .update(nutritionLogsTable)
      .set({
        logDate: data.logDate,
        mealType: data.mealType,
        title: data.title,
        description: data.description,
        isVegetarian: data.isVegetarian,
        tags: data.tags,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(nutritionLogsTable.id, id), eq(nutritionLogsTable.userId, req.user!.id)))
      .returning();

    if (!entry) {
      res.status(404).json({ success: false, message: "Meal entry not found." });
      return;
    }

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Update meal error");
    res.status(500).json({ success: false, message: "Failed to update meal entry." });
  }
});

router.delete("/nutrition/meals/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid meal ID." });
      return;
    }

    const deleted = await db
      .delete(nutritionLogsTable)
      .where(and(eq(nutritionLogsTable.id, id), eq(nutritionLogsTable.userId, req.user!.id)))
      .returning({ id: nutritionLogsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Meal entry not found." });
      return;
    }

    res.json({ success: true, message: "Meal entry deleted." });
  } catch (err) {
    logger.error({ err }, "Delete meal error");
    res.status(500).json({ success: false, message: "Failed to delete meal entry." });
  }
});

router.get("/nutrition/hydration", requireAuth, async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(hydrationLogsTable)
      .where(eq(hydrationLogsTable.userId, req.user!.id))
      .orderBy(desc(hydrationLogsTable.logDate));

    res.json({ success: true, entries });
  } catch (err) {
    logger.error({ err }, "Fetch hydration error");
    res.status(500).json({ success: false, message: "Failed to load hydration logs." });
  }
});

router.put("/nutrition/hydration", requireAuth, async (req, res) => {
  try {
    const data = parseBody(hydrationLogSchema, req.body, res);
    if (!data) return;

    const existing = await db
      .select()
      .from(hydrationLogsTable)
      .where(
        and(
          eq(hydrationLogsTable.userId, req.user!.id),
          eq(hydrationLogsTable.logDate, data.logDate),
        ),
      )
      .limit(1);

    if (existing[0]) {
      const [entry] = await db
        .update(hydrationLogsTable)
        .set({ glasses: data.glasses, updatedAt: new Date() })
        .where(eq(hydrationLogsTable.id, existing[0].id))
        .returning();
      res.json({ success: true, entry });
      return;
    }

    const [entry] = await db
      .insert(hydrationLogsTable)
      .values({
        userId: req.user!.id,
        logDate: data.logDate,
        glasses: data.glasses,
      })
      .returning();

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Save hydration error");
    res.status(500).json({ success: false, message: "Failed to save hydration entry." });
  }
});

export default router;
