import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, hygienePreferencesTable } from "@workspace/db";
import { hygienePreferencesSchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/hygiene/preferences", requireAuth, async (req, res) => {
  try {
    const [prefs] = await db
      .select()
      .from(hygienePreferencesTable)
      .where(eq(hygienePreferencesTable.userId, req.user!.id))
      .limit(1);

    res.json({
      success: true,
      preferences: prefs ?? {
        checklist: [],
        preferredProduct: "",
        reminderIntervalHours: 4,
      },
    });
  } catch (err) {
    logger.error({ err }, "Fetch hygiene prefs error");
    res.status(500).json({ success: false, message: "Failed to load hygiene preferences." });
  }
});

router.put("/hygiene/preferences", requireAuth, async (req, res) => {
  try {
    const data = parseBody(hygienePreferencesSchema, req.body, res);
    if (!data) return;

    const [existing] = await db
      .select()
      .from(hygienePreferencesTable)
      .where(eq(hygienePreferencesTable.userId, req.user!.id))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(hygienePreferencesTable)
        .set({
          checklist: data.checklist ?? existing.checklist,
          preferredProduct: data.preferredProduct ?? existing.preferredProduct,
          reminderIntervalHours: data.reminderIntervalHours ?? existing.reminderIntervalHours,
          updatedAt: new Date(),
        })
        .where(eq(hygienePreferencesTable.id, existing.id))
        .returning();
      res.json({ success: true, preferences: updated });
      return;
    }

    const [created] = await db
      .insert(hygienePreferencesTable)
      .values({
        userId: req.user!.id,
        checklist: data.checklist ?? [],
        preferredProduct: data.preferredProduct ?? "",
        reminderIntervalHours: data.reminderIntervalHours ?? 4,
      })
      .returning();

    res.json({ success: true, preferences: created });
  } catch (err) {
    logger.error({ err }, "Save hygiene prefs error");
    res.status(500).json({ success: false, message: "Failed to save hygiene preferences." });
  }
});

export default router;
