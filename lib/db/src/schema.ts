import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  boolean,
  date,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull().default(""),
    age: integer("age"),
    bmi: real("bmi"),
    cyclePhase: text("cycle_phase").notNull().default(""),
    menopauseStatus: text("menopause_status").notNull().default(""),
    pcosStatus: text("pcos_status").notNull().default(""),
    onboardingGoals: jsonb("onboarding_goals").$type<string[]>().notNull().default([]),
    cycleRegularity: text("cycle_regularity").notNull().default(""),
    onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
    language: text("language").notNull().default("en"),
    timezone: text("timezone").notNull().default("UTC"),
    pushEnabled: boolean("push_enabled").notNull().default(true),
    pcosOptIn: boolean("pcos_opt_in").notNull().default(false),
    menopauseOptIn: boolean("menopause_opt_in").notNull().default(false),
    weightTrackingEnabled: boolean("weight_tracking_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessionsTable = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("sessions_user_idx").on(t.userId),
    uniqueIndex("sessions_token_idx").on(t.tokenHash),
  ],
);

export const passwordResetTokensTable = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("pw_reset_user_idx").on(t.userId)],
);

export const cycleEntriesTable = pgTable(
  "cycle_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    flow: text("flow").notNull().default("medium"),
    mood: text("mood").notNull().default(""),
    symptoms: jsonb("symptoms").$type<string[]>().notNull().default([]),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("cycle_entries_user_date_idx").on(t.userId, t.startDate)],
);

export const symptomLogsTable = pgTable(
  "symptom_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    domain: text("domain").notNull().default("cycle"),
    logDate: date("log_date").notNull(),
    symptoms: jsonb("symptoms").$type<string[]>().notNull().default([]),
    mood: text("mood").notNull().default(""),
    severity: integer("severity").notNull().default(2),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("symptom_logs_user_domain_idx").on(t.userId, t.domain, t.logDate)],
);

export const weightLogsTable = pgTable(
  "weight_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    weight: real("weight").notNull(),
    unit: text("unit").notNull().default("kg"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("weight_logs_user_date_idx").on(t.userId, t.logDate)],
);

export const nutritionLogsTable = pgTable(
  "nutrition_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    mealType: text("meal_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    isVegetarian: boolean("is_vegetarian").notNull().default(true),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("nutrition_logs_user_date_idx").on(t.userId, t.logDate)],
);

export const hydrationLogsTable = pgTable(
  "hydration_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    glasses: integer("glasses").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("hydration_logs_user_date_uidx").on(t.userId, t.logDate)],
);

export const hygienePreferencesTable = pgTable("hygiene_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  checklist: jsonb("checklist").$type<string[]>().notNull().default([]),
  preferredProduct: text("preferred_product").notNull().default(""),
  reminderIntervalHours: integer("reminder_interval_hours").notNull().default(4),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const fitnessLogsTable = pgTable(
  "fitness_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    activityType: text("activity_type").notNull(),
    title: text("title").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    intensity: text("intensity").notNull().default("gentle"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("fitness_logs_user_date_idx").on(t.userId, t.logDate)],
);

export const sleepLogsTable = pgTable(
  "sleep_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    sleepTime: text("sleep_time").notNull(),
    wakeTime: text("wake_time").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    quality: integer("quality").notNull().default(3),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sleep_logs_user_date_idx").on(t.userId, t.logDate)],
);

export const remindersTable = pgTable(
  "reminders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull().default(""),
    category: text("category").notNull(),
    scheduledDate: date("scheduled_date"),
    scheduledTime: text("scheduled_time").notNull(),
    frequency: text("frequency").notNull().default("daily"),
    daysOfWeek: jsonb("days_of_week").$type<number[]>().notNull().default([]),
    timezone: text("timezone").notNull().default("UTC"),
    enabled: boolean("enabled").notNull().default(true),
    snoozedUntil: timestamp("snoozed_until", { withTimezone: true }),
    lastTriggeredAt: timestamp("last_triggered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("reminders_user_idx").on(t.userId)],
);

export const notificationsTable = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    reminderId: uuid("reminder_id").references(() => remindersTable.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    message: text("message").notNull().default(""),
    category: text("category").notNull().default("general"),
    dedupKey: text("dedup_key").unique(),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_dedup_idx").on(t.dedupKey),
  ],
);

export const pushSubscriptionsTable = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("push_subs_user_idx").on(t.userId)],
);

export const communityPostsTable = pgTable(
  "community_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    moderationStatus: text("moderation_status").notNull().default("approved"),
    isRemoved: boolean("is_removed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("community_posts_cat_idx").on(t.category, t.createdAt),
    index("community_posts_author_idx").on(t.authorId),
  ],
);

export const communityCommentsTable = pgTable(
  "community_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => communityPostsTable.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    isRemoved: boolean("is_removed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("community_comments_post_idx").on(t.postId, t.createdAt)],
);

export const communityLikesTable = pgTable(
  "community_likes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => communityPostsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const communitySavesTable = pgTable(
  "community_saves",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => communityPostsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const communityReportsTable = pgTable(
  "community_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    reason: text("reason").notNull(),
    details: text("details").notNull().default(""),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("community_reports_target_idx").on(t.targetType, t.targetId)],
);

// Preserved legacy tables for backward compatibility with original routes
export const contactMessagesTable = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cycleDataTable = pgTable("cycle_data", {
  id: uuid("id").defaultRandom().primaryKey(),
  cycleDate: text("cycle_date").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
