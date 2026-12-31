import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, symptomLogsTable, weightLogsTable } from "@workspace/db";
import { symptomLogSchema, weightLogSchema } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/symptoms", requireAuth, async (req, res) => {
  try {
    const domain = typeof req.query["domain"] === "string" ? req.query["domain"] : "";
    const whereClause =
      domain && ["cycle", "pcos", "menopause", "general"].includes(domain)
        ? and(eq(symptomLogsTable.userId, req.user!.id), eq(symptomLogsTable.domain, domain))
        : eq(symptomLogsTable.userId, req.user!.id);

    const entries = await db
      .select()
      .from(symptomLogsTable)
      .where(whereClause)
      .orderBy(desc(symptomLogsTable.logDate), desc(symptomLogsTable.createdAt));

    res.json({ success: true, entries });
  } catch (err) {
    logger.error({ err }, "Fetch symptoms error");
    res.status(500).json({ success: false, message: "Failed to load symptom logs." });
  }
});

router.post("/symptoms", requireAuth, async (req, res) => {
  try {
    const data = parseBody(symptomLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .insert(symptomLogsTable)
      .values({
        userId: req.user!.id,
        domain: data.domain,
        logDate: data.logDate,
        symptoms: data.symptoms,
        mood: data.mood,
        severity: data.severity,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create symptom log error");
    res.status(500).json({ success: false, message: "Failed to save symptom log." });
  }
});

router.put("/symptoms/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid symptom log ID." });
      return;
    }
    const data = parseBody(symptomLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .update(symptomLogsTable)
      .set({
        domain: data.domain,
        logDate: data.logDate,
        symptoms: data.symptoms,
        mood: data.mood,
        severity: data.severity,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(symptomLogsTable.id, id), eq(symptomLogsTable.userId, req.user!.id)))
      .returning();

    if (!entry) {
      res.status(404).json({ success: false, message: "Symptom log not found." });
      return;
    }

    res.json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Update symptom log error");
    res.status(500).json({ success: false, message: "Failed to update symptom log." });
  }
});

router.delete("/symptoms/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid symptom log ID." });
      return;
    }

    const deleted = await db
      .delete(symptomLogsTable)
      .where(and(eq(symptomLogsTable.id, id), eq(symptomLogsTable.userId, req.user!.id)))
      .returning({ id: symptomLogsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Symptom log not found." });
      return;
    }

    res.json({ success: true, message: "Symptom log deleted." });
  } catch (err) {
    logger.error({ err }, "Delete symptom log error");
    res.status(500).json({ success: false, message: "Failed to delete symptom log." });
  }
});

// Weight logs (optional PCOS/wellness tracking)
router.get("/weights", requireAuth, async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(weightLogsTable)
      .where(eq(weightLogsTable.userId, req.user!.id))
      .orderBy(desc(weightLogsTable.logDate), desc(weightLogsTable.createdAt));

    res.json({ success: true, entries });
  } catch (err) {
    logger.error({ err }, "Fetch weights error");
    res.status(500).json({ success: false, message: "Failed to load weight entries." });
  }
});

router.post("/weights", requireAuth, async (req, res) => {
  try {
    const data = parseBody(weightLogSchema, req.body, res);
    if (!data) return;

    const [entry] = await db
      .insert(weightLogsTable)
      .values({
        userId: req.user!.id,
        logDate: data.logDate,
        weight: data.weight,
        unit: data.unit,
        notes: data.notes,
      })
      .returning();

    res.status(201).json({ success: true, entry });
  } catch (err) {
    logger.error({ err }, "Create weight log error");
    res.status(500).json({ success: false, message: "Failed to save weight entry." });
  }
});

router.delete("/weights/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid weight entry ID." });
      return;
    }

    const deleted = await db
      .delete(weightLogsTable)
      .where(and(eq(weightLogsTable.id, id), eq(weightLogsTable.userId, req.user!.id)))
      .returning({ id: weightLogsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Weight entry not found." });
      return;
    }

    res.json({ success: true, message: "Weight entry deleted." });
  } catch (err) {
    logger.error({ err }, "Delete weight log error");
    res.status(500).json({ success: false, message: "Failed to delete weight entry." });
  }
});

export default router;
