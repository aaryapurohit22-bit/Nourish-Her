import { z } from "zod";
export { z };

export const HealthCheckResponse = z.object({
  status: z.string(),
  database: z.string().optional(),
});

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format");
export const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format");

export const languageSchema = z.enum(["en", "hi", "mr"]);
export const cyclePhaseSchema = z.enum(["", "menstrual", "follicular", "ovulation", "luteal"]);
export const menopauseStatusSchema = z.enum([
  "",
  "none",
  "perimenopause",
  "menopause",
  "postmenopause",
]);
export const pcosStatusSchema = z.enum(["", "yes", "no", "unsure"]);

export const registerSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().max(80).optional().default(""),
  language: languageSchema.optional().default("en"),
  timezone: z.string().trim().max(100).optional().default("UTC"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(128),
});

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
  age: z.number().int().min(10).max(120).nullable().optional(),
  bmi: z.number().min(10).max(80).nullable().optional(),
  cyclePhase: cyclePhaseSchema.optional(),
  menopauseStatus: menopauseStatusSchema.optional(),
  pcosStatus: pcosStatusSchema.optional(),
  onboardingGoals: z.array(z.string().max(100)).max(12).optional(),
  cycleRegularity: z.string().max(100).optional(),
  onboardingCompleted: z.boolean().optional(),
  language: languageSchema.optional(),
  timezone: z.string().trim().max(100).optional(),
  pushEnabled: z.boolean().optional(),
  pcosOptIn: z.boolean().optional(),
  menopauseOptIn: z.boolean().optional(),
  weightTrackingEnabled: z.boolean().optional(),
});

export const cycleEntrySchema = z.object({
  startDate: isoDateSchema,
  endDate: isoDateSchema.nullable().optional(),
  flow: z.enum(["spotting", "light", "medium", "heavy"]).optional().default("medium"),
  mood: z.string().trim().max(60).optional().default(""),
  symptoms: z.array(z.string().trim().max(60)).max(20).optional().default([]),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const symptomLogSchema = z.object({
  domain: z.enum(["cycle", "pcos", "menopause", "general"]).optional().default("cycle"),
  logDate: isoDateSchema,
  symptoms: z.array(z.string().trim().min(1).max(80)).min(1, "Select at least one symptom").max(20),
  mood: z.string().trim().max(60).optional().default(""),
  severity: z.number().int().min(1).max(5).optional().default(2),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const weightLogSchema = z.object({
  logDate: isoDateSchema,
  weight: z.number().positive("Weight must be greater than zero").max(500),
  unit: z.enum(["kg", "lb"]).default("kg"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const nutritionLogSchema = z.object({
  logDate: isoDateSchema,
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  title: z.string().trim().min(1, "Meal title is required").max(160),
  description: z.string().trim().max(600).optional().default(""),
  isVegetarian: z.boolean().optional().default(true),
  tags: z.array(z.string().trim().max(40)).max(10).optional().default([]),
  notes: z.string().trim().max(600).optional().default(""),
});

export const hydrationLogSchema = z.object({
  logDate: isoDateSchema,
  glasses: z.number().int().min(0).max(40),
});

export const hygienePreferencesSchema = z.object({
  checklist: z.array(z.string().trim().max(60)).max(20).optional(),
  preferredProduct: z.enum(["", "pads", "tampons", "cups", "cloth"]).optional(),
  reminderIntervalHours: z.number().int().min(2).max(12).optional(),
});

export const fitnessLogSchema = z.object({
  logDate: isoDateSchema,
  activityType: z.enum(["walking", "yoga", "stretching", "strength", "cardio", "mobility", "other"]),
  title: z.string().trim().min(1, "Activity title is required").max(140),
  durationMinutes: z.number().int().min(1, "Duration must be at least 1 minute").max(600),
  intensity: z.enum(["gentle", "moderate", "vigorous"]).optional().default("gentle"),
  notes: z.string().trim().max(800).optional().default(""),
});

export const sleepLogSchema = z.object({
  logDate: isoDateSchema,
  sleepTime: timeSchema,
  wakeTime: timeSchema,
  quality: z.number().int().min(1).max(5).optional().default(3),
  notes: z.string().trim().max(800).optional().default(""),
});

export const reminderCategorySchema = z.enum([
  "period",
  "cycle",
  "symptoms",
  "hydration",
  "nutrition",
  "hygiene",
  "self_care",
]);

export const reminderFrequencySchema = z.enum(["once", "daily", "weekly", "monthly"]);

export const reminderSchema = z.object({
  title: z.string().trim().min(1, "Reminder title is required").max(140),
  message: z.string().trim().max(400).optional().default(""),
  category: reminderCategorySchema,
  scheduledDate: isoDateSchema.nullable().optional(),
  scheduledTime: timeSchema,
  frequency: reminderFrequencySchema.optional().default("daily"),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional().default([]),
  timezone: z.string().trim().max(100).optional().default("UTC"),
  enabled: z.boolean().optional().default(true),
});

export const snoozeReminderSchema = z.object({
  minutes: z.number().int().min(5).max(1440).default(30),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const communityCategorySchema = z.enum([
  "periods",
  "pcos",
  "nutrition",
  "menopause",
  "general",
]);

export const communityPostSchema = z.object({
  category: communityCategorySchema,
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(180),
  body: z.string().trim().min(10, "Please share a little more detail (at least 10 characters)").max(3000),
  isAnonymous: z.boolean().optional().default(false),
});

export const communityCommentSchema = z.object({
  body: z.string().trim().min(2, "Comment cannot be empty").max(1500),
  isAnonymous: z.boolean().optional().default(false),
});

export const communityReportSchema = z.object({
  targetType: z.enum(["post", "comment"]),
  targetId: z.string().uuid(),
  reason: z.enum(["misinformation", "harassment", "unsafe_medical_claim", "spam", "inappropriate"]),
  details: z.string().trim().max(600).optional().default(""),
});
