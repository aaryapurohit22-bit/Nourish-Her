import fs from "node:fs";
import path from "node:path";
import webpush from "web-push";
import { and, eq, lte, or, isNull } from "drizzle-orm";
import {
  db,
  remindersTable,
  notificationsTable,
  pushSubscriptionsTable,
  cycleEntriesTable,
  usersTable,
} from "@workspace/db";
import { computeCycleSummary, diffDays } from "./cycle-calc";
import { logger } from "./logger";

interface VapidKeys {
  publicKey: string;
  privateKey: string;
  subject: string;
}

let vapidKeys: VapidKeys | null = null;
let schedulerTimer: NodeJS.Timeout | null = null;
let isTicking = false;

function loadOrCreateVapidKeys(): VapidKeys {
  if (vapidKeys) return vapidKeys;

  const envPub = process.env["VAPID_PUBLIC_KEY"]?.trim();
  const envPriv = process.env["VAPID_PRIVATE_KEY"]?.trim();
  const subject = process.env["VAPID_SUBJECT"]?.trim() || "mailto:hello@nourishher.app";

  if (envPub && envPriv) {
    vapidKeys = { publicKey: envPub, privateKey: envPriv, subject };
    webpush.setVapidDetails(subject, envPub, envPriv);
    return vapidKeys;
  }

  const keyFile = path.resolve(process.cwd(), "data", "vapid-keys.json");
  try {
    if (fs.existsSync(keyFile)) {
      const parsed = JSON.parse(fs.readFileSync(keyFile, "utf-8")) as {
        publicKey: string;
        privateKey: string;
      };
      if (parsed.publicKey && parsed.privateKey) {
        vapidKeys = { ...parsed, subject };
        webpush.setVapidDetails(subject, parsed.publicKey, parsed.privateKey);
        return vapidKeys;
      }
    }
  } catch (err) {
    logger.warn({ err }, "Could not read persisted VAPID keys; regenerating");
  }

  const generated = webpush.generateVAPIDKeys();
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(
    keyFile,
    JSON.stringify({ publicKey: generated.publicKey, privateKey: generated.privateKey }, null, 2),
    "utf-8",
  );
  vapidKeys = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
  };
  webpush.setVapidDetails(subject, generated.publicKey, generated.privateKey);
  return vapidKeys;
}

export function getVapidPublicKey(): string {
  return loadOrCreateVapidKeys().publicKey;
}

function getLocalParts(date: Date, timezone: string): {
  dateStr: string;
  timeStr: string;
  dayOfWeek: number;
  dayOfMonth: number;
} {
  let safeTz = timezone || "UTC";
  try {
    Intl.DateTimeFormat(undefined, { timeZone: safeTz });
  } catch {
    safeTz = "UTC";
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const hourRaw = get("hour");
  const hour = hourRaw === "24" ? "00" : hourRaw;
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    timeStr: `${hour}:${get("minute")}`,
    dayOfWeek: weekdayMap[get("weekday")] ?? date.getUTCDay(),
    dayOfMonth: Number(get("day")) || date.getUTCDate(),
  };
}

export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; url?: string; category?: string },
): Promise<void> {
  loadOrCreateVapidKeys();
  const subs = await db
    .select()
    .from(pushSubscriptionsTable)
    .where(eq(pushSubscriptionsTable.userId, userId));

  if (subs.length === 0) return;

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/reminders",
    category: payload.category || "general",
  });

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        message,
      );
    } catch (err: unknown) {
      const statusCode =
        err && typeof err === "object" && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;
      if (statusCode === 404 || statusCode === 410) {
        await db.delete(pushSubscriptionsTable).where(eq(pushSubscriptionsTable.id, sub.id));
      } else {
        logger.warn({ err, userId }, "Web push delivery failed");
      }
    }
  }
}

export async function createNotificationIfUnique(input: {
  userId: string;
  reminderId?: string | null;
  title: string;
  message: string;
  category: string;
  dedupKey: string;
}): Promise<boolean> {
  try {
    const [inserted] = await db
      .insert(notificationsTable)
      .values({
        userId: input.userId,
        reminderId: input.reminderId ?? null,
        title: input.title,
        message: input.message,
        category: input.category,
        dedupKey: input.dedupKey,
        isRead: false,
      })
      .onConflictDoNothing({ target: notificationsTable.dedupKey })
      .returning();

    if (!inserted) return false;

    const [user] = await db
      .select({ pushEnabled: usersTable.pushEnabled })
      .from(usersTable)
      .where(eq(usersTable.id, input.userId))
      .limit(1);

    if (user?.pushEnabled !== false) {
      await sendPushToUser(input.userId, {
        title: input.title,
        body: input.message || "A gentle reminder from Nourish Her.",
        category: input.category,
        url: input.category === "period" || input.category === "cycle" ? "/cycle" : "/reminders",
      });
    }
    return true;
  } catch (err) {
    logger.warn({ err, dedupKey: input.dedupKey }, "Failed to create notification");
    return false;
  }
}

export async function runReminderTick(): Promise<void> {
  if (isTicking) return;
  isTicking = true;

  try {
    const now = new Date();
    const dueReminders = await db
      .select()
      .from(remindersTable)
      .where(
        and(
          eq(remindersTable.enabled, true),
          or(isNull(remindersTable.snoozedUntil), lte(remindersTable.snoozedUntil, now)),
        ),
      );

    for (const reminder of dueReminders) {
      const local = getLocalParts(now, reminder.timezone || "UTC");

      // Handle snoozed reminders whose snooze timer has just elapsed
      if (reminder.snoozedUntil && reminder.snoozedUntil <= now) {
        const snoozeKey = `snooze:${reminder.id}:${reminder.snoozedUntil.toISOString().slice(0, 16)}`;
        const created = await createNotificationIfUnique({
          userId: reminder.userId,
          reminderId: reminder.id,
          title: reminder.title,
          message: reminder.message || "Snoozed reminder from Nourish Her.",
          category: reminder.category,
          dedupKey: snoozeKey,
        });
        await db
          .update(remindersTable)
          .set({
            snoozedUntil: null,
            lastTriggeredAt: created ? now : reminder.lastTriggeredAt,
            updatedAt: now,
          })
          .where(eq(remindersTable.id, reminder.id));
        continue;
      }

      if (reminder.scheduledTime !== local.timeStr) continue;

      let shouldFire = false;
      if (reminder.frequency === "once") {
        shouldFire = Boolean(reminder.scheduledDate && reminder.scheduledDate === local.dateStr);
      } else if (reminder.frequency === "daily") {
        shouldFire = true;
      } else if (reminder.frequency === "weekly") {
        const days = Array.isArray(reminder.daysOfWeek) ? reminder.daysOfWeek : [];
        shouldFire = days.length === 0 ? true : days.includes(local.dayOfWeek);
      } else if (reminder.frequency === "monthly") {
        const targetDay = reminder.scheduledDate
          ? Number(reminder.scheduledDate.split("-")[2])
          : 1;
        shouldFire = local.dayOfMonth === targetDay;
      }

      if (!shouldFire) continue;

      const dedupKey = `rem:${reminder.id}:${local.dateStr}:${local.timeStr}`;
      const created = await createNotificationIfUnique({
        userId: reminder.userId,
        reminderId: reminder.id,
        title: reminder.title,
        message: reminder.message || "A gentle reminder from Nourish Her.",
        category: reminder.category,
        dedupKey,
      });

      if (created) {
        await db
          .update(remindersTable)
          .set({
            lastTriggeredAt: now,
            enabled: reminder.frequency === "once" ? false : reminder.enabled,
            updatedAt: now,
          })
          .where(eq(remindersTable.id, reminder.id));
      }
    }

    // Automatic upcoming estimated period alerts for users who logged cycles
    const cycleRows = await db.select().from(cycleEntriesTable);
    if (cycleRows.length > 0) {
      const byUser = new Map<string, typeof cycleRows>();
      for (const row of cycleRows) {
        const existing = byUser.get(row.userId) ?? [];
        existing.push(row);
        byUser.set(row.userId, existing);
      }

      for (const [userId, entries] of byUser.entries()) {
        const [user] = await db
          .select({ timezone: usersTable.timezone, pushEnabled: usersTable.pushEnabled })
          .from(usersTable)
          .where(eq(usersTable.id, userId))
          .limit(1);
        if (!user) continue;

        const local = getLocalParts(now, user.timezone || "UTC");
        const summary = computeCycleSummary(entries, local.dateStr);
        if (!summary.estimatedNextPeriodDate) continue;

        const daysUntil = diffDays(local.dateStr, summary.estimatedNextPeriodDate);
        if (daysUntil === 2 || daysUntil === 0) {
          const title =
            daysUntil === 0
              ? "Estimated period start today"
              : "Estimated period in 2 days";
          const message =
            daysUntil === 0
              ? "Based on your logged cycle history, your next period is estimated to begin around today. This is an estimate, not a guaranteed date."
              : `Based on your logged cycle history, your next period is estimated around ${summary.estimatedNextPeriodDate}. This is an estimate, not a guaranteed date.`;
          await createNotificationIfUnique({
            userId,
            title,
            message,
            category: "period",
            dedupKey: `est-period:${userId}:${summary.estimatedNextPeriodDate}:${daysUntil}`,
          });
        }
      }
    }
  } catch (err) {
    logger.error({ err }, "Reminder scheduler tick error");
  } finally {
    isTicking = false;
  }
}

export function startReminderScheduler(): void {
  loadOrCreateVapidKeys();
  if (schedulerTimer) return;
  void runReminderTick();
  schedulerTimer = setInterval(() => {
    void runReminderTick();
  }, 30_000);
  schedulerTimer.unref();
  logger.info("Reminder scheduler started");
}

export function stopReminderScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}
