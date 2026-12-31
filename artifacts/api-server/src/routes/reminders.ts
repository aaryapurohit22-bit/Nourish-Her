import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  db,
  remindersTable,
  notificationsTable,
  pushSubscriptionsTable,
} from "@workspace/db";
import {
  reminderSchema,
  snoozeReminderSchema,
  pushSubscriptionSchema,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import {
  getVapidPublicKey,
  createNotificationIfUnique,
} from "../lib/scheduler";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/reminders/vapid-public-key", (_req, res) => {
  res.json({ success: true, publicKey: getVapidPublicKey() });
});

router.get("/reminders", requireAuth, async (req, res) => {
  try {
    const reminders = await db
      .select()
      .from(remindersTable)
      .where(eq(remindersTable.userId, req.user!.id))
      .orderBy(desc(remindersTable.createdAt));
    res.json({ success: true, reminders });
  } catch (err) {
    logger.error({ err }, "Fetch reminders error");
    res.status(500).json({ success: false, message: "Failed to load reminders." });
  }
});

router.post("/reminders", requireAuth, async (req, res) => {
  try {
    const data = parseBody(reminderSchema, req.body, res);
    if (!data) return;

    const [reminder] = await db
      .insert(remindersTable)
      .values({
        userId: req.user!.id,
        title: data.title,
        message: data.message,
        category: data.category,
        scheduledDate: data.scheduledDate ?? null,
        scheduledTime: data.scheduledTime,
        frequency: data.frequency,
        daysOfWeek: data.daysOfWeek,
        timezone: data.timezone || req.user!.timezone || "UTC",
        enabled: data.enabled,
      })
      .returning();

    res.status(201).json({ success: true, reminder });
  } catch (err) {
    logger.error({ err }, "Create reminder error");
    res.status(500).json({ success: false, message: "Failed to create reminder." });
  }
});

router.put("/reminders/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid reminder ID." });
      return;
    }
    const data = parseBody(reminderSchema.partial(), req.body, res);
    if (!data) return;

    const updateValues: Partial<typeof remindersTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.title !== undefined) updateValues.title = data.title;
    if (data.message !== undefined) updateValues.message = data.message;
    if (data.category !== undefined) updateValues.category = data.category;
    if (data.scheduledDate !== undefined) updateValues.scheduledDate = data.scheduledDate;
    if (data.scheduledTime !== undefined) updateValues.scheduledTime = data.scheduledTime;
    if (data.frequency !== undefined) updateValues.frequency = data.frequency;
    if (data.daysOfWeek !== undefined) updateValues.daysOfWeek = data.daysOfWeek;
    if (data.timezone !== undefined) updateValues.timezone = data.timezone;
    if (data.enabled !== undefined) {
      updateValues.enabled = data.enabled;
      if (data.enabled) updateValues.snoozedUntil = null;
    }

    const [reminder] = await db
      .update(remindersTable)
      .set(updateValues)
      .where(and(eq(remindersTable.id, id), eq(remindersTable.userId, req.user!.id)))
      .returning();

    if (!reminder) {
      res.status(404).json({ success: false, message: "Reminder not found." });
      return;
    }

    res.json({ success: true, reminder });
  } catch (err) {
    logger.error({ err }, "Update reminder error");
    res.status(500).json({ success: false, message: "Failed to update reminder." });
  }
});

router.post("/reminders/:id/snooze", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid reminder ID." });
      return;
    }
    const data = parseBody(snoozeReminderSchema, req.body ?? {}, res);
    if (!data) return;

    const snoozedUntil = new Date(Date.now() + (data.minutes ?? 30) * 60 * 1000);
    const [reminder] = await db
      .update(remindersTable)
      .set({ snoozedUntil, updatedAt: new Date() })
      .where(and(eq(remindersTable.id, id), eq(remindersTable.userId, req.user!.id)))
      .returning();

    if (!reminder) {
      res.status(404).json({ success: false, message: "Reminder not found." });
      return;
    }

    res.json({ success: true, reminder });
  } catch (err) {
    logger.error({ err }, "Snooze reminder error");
    res.status(500).json({ success: false, message: "Failed to snooze reminder." });
  }
});

router.delete("/reminders/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid reminder ID." });
      return;
    }

    const deleted = await db
      .delete(remindersTable)
      .where(and(eq(remindersTable.id, id), eq(remindersTable.userId, req.user!.id)))
      .returning({ id: remindersTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Reminder not found." });
      return;
    }

    res.json({ success: true, message: "Reminder deleted." });
  } catch (err) {
    logger.error({ err }, "Delete reminder error");
    res.status(500).json({ success: false, message: "Failed to delete reminder." });
  }
});

router.post("/reminders/push-subscribe", requireAuth, async (req, res) => {
  try {
    const data = parseBody(pushSubscriptionSchema, req.body, res);
    if (!data) return;

    const existing = await db
      .select()
      .from(pushSubscriptionsTable)
      .where(eq(pushSubscriptionsTable.endpoint, data.endpoint))
      .limit(1);

    if (existing[0]) {
      await db
        .update(pushSubscriptionsTable)
        .set({
          userId: req.user!.id,
          p256dh: data.keys.p256dh,
          auth: data.keys.auth,
          userAgent: req.headers["user-agent"] || "",
        })
        .where(eq(pushSubscriptionsTable.id, existing[0].id));
    } else {
      await db.insert(pushSubscriptionsTable).values({
        userId: req.user!.id,
        endpoint: data.endpoint,
        p256dh: data.keys.p256dh,
        auth: data.keys.auth,
        userAgent: req.headers["user-agent"] || "",
      });
    }

    res.json({ success: true, message: "Browser notifications enabled." });
  } catch (err) {
    logger.error({ err }, "Push subscribe error");
    res.status(500).json({ success: false, message: "Failed to save push subscription." });
  }
});

router.delete("/reminders/push-subscribe", requireAuth, async (req, res) => {
  try {
    const endpoint =
      typeof req.body?.endpoint === "string" ? req.body.endpoint : "";
    if (endpoint) {
      await db
        .delete(pushSubscriptionsTable)
        .where(
          and(
            eq(pushSubscriptionsTable.userId, req.user!.id),
            eq(pushSubscriptionsTable.endpoint, endpoint),
          ),
        );
    } else {
      await db
        .delete(pushSubscriptionsTable)
        .where(eq(pushSubscriptionsTable.userId, req.user!.id));
    }
    res.json({ success: true, message: "Browser notifications disabled." });
  } catch (err) {
    logger.error({ err }, "Push unsubscribe error");
    res.status(500).json({ success: false, message: "Failed to remove subscription." });
  }
});

router.post("/reminders/test-notification", requireAuth, async (req, res) => {
  try {
    const key = `test:${req.user!.id}:${Date.now()}`;
    await createNotificationIfUnique({
      userId: req.user!.id,
      title: "Nourish Her check-in",
      message: "Your reminders and notifications are connected and working.",
      category: "self_care",
      dedupKey: key,
    });
    res.json({ success: true, message: "Test notification sent." });
  } catch (err) {
    logger.error({ err }, "Test notification error");
    res.status(500).json({ success: false, message: "Could not send test notification." });
  }
});

// Notification history routes
router.get("/notifications", requireAuth, async (req, res) => {
  try {
    const notifications = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, req.user!.id))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(100);

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    logger.error({ err }, "Fetch notifications error");
    res.status(500).json({ success: false, message: "Failed to load notifications." });
  }
});

router.patch("/notifications/read-all", requireAuth, async (req, res) => {
  try {
    await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.userId, req.user!.id));
    res.json({ success: true, message: "All notifications marked as read." });
  } catch (err) {
    logger.error({ err }, "Mark all read error");
    res.status(500).json({ success: false, message: "Failed to update notifications." });
  }
});

router.patch("/notifications/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid notification ID." });
      return;
    }
    const isRead = typeof req.body?.isRead === "boolean" ? req.body.isRead : true;
    const [updated] = await db
      .update(notificationsTable)
      .set({ isRead })
      .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.user!.id)))
      .returning();

    if (!updated) {
      res.status(404).json({ success: false, message: "Notification not found." });
      return;
    }
    res.json({ success: true, notification: updated });
  } catch (err) {
    logger.error({ err }, "Update notification error");
    res.status(500).json({ success: false, message: "Failed to update notification." });
  }
});

router.delete("/notifications/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid notification ID." });
      return;
    }
    const deleted = await db
      .delete(notificationsTable)
      .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.user!.id)))
      .returning({ id: notificationsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Notification not found." });
      return;
    }
    res.json({ success: true, message: "Notification deleted." });
  } catch (err) {
    logger.error({ err }, "Delete notification error");
    res.status(500).json({ success: false, message: "Failed to delete notification." });
  }
});

export default router;
