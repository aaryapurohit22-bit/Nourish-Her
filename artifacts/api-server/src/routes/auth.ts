import { Router, type IRouter } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import {
  db,
  usersTable,
  sessionsTable,
  passwordResetTokensTable,
} from "@workspace/db";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from "@workspace/api-zod";
import {
  hashPassword,
  verifyPassword,
  generateOpaqueToken,
  hashToken,
  toSafeUser,
} from "../lib/security";
import {
  requireAuth,
  setSessionCookie,
  clearSessionCookie,
  extractSessionToken,
  SESSION_TTL_MS,
} from "../middlewares/auth";
import { parseBody } from "../lib/validation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  try {
    const data = parseBody(registerSchema, req.body, res);
    if (!data) return;

    const email = data.email.toLowerCase();
    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({
        success: false,
        message: "An account with this email address already exists.",
      });
      return;
    }

    const passwordHash = hashPassword(data.password);
    const [created] = await db
      .insert(usersTable)
      .values({
        email,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName ?? "",
        language: data.language ?? "en",
        timezone: data.timezone || "UTC",
      })
      .returning();

    if (!created) {
      res.status(500).json({ success: false, message: "Could not create account." });
      return;
    }

    const rawToken = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await db.insert(sessionsTable).values({
      userId: created.id,
      tokenHash: hashToken(rawToken),
      expiresAt,
    });

    setSessionCookie(res, rawToken);
    res.status(201).json({
      success: true,
      user: toSafeUser(created),
      token: process.env["NODE_ENV"] === "production" ? undefined : rawToken,
    });
  } catch (err) {
    logger.error({ err }, "Register error");
    res.status(500).json({ success: false, message: "Failed to register account." });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const data = parseBody(loginSchema, req.body, res);
    if (!data) return;

    const email = data.email.toLowerCase();
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user || !verifyPassword(data.password, user.passwordHash)) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const rawToken = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await db.insert(sessionsTable).values({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt,
    });

    setSessionCookie(res, rawToken);
    res.json({
      success: true,
      user: toSafeUser(user),
      token: process.env["NODE_ENV"] === "production" ? undefined : rawToken,
    });
  } catch (err) {
    logger.error({ err }, "Login error");
    res.status(500).json({ success: false, message: "Failed to sign in." });
  }
});

router.post("/auth/logout", async (req, res) => {
  try {
    const rawToken = extractSessionToken(req);
    if (rawToken) {
      await db
        .delete(sessionsTable)
        .where(eq(sessionsTable.tokenHash, hashToken(rawToken)));
    }
    clearSessionCookie(res);
    res.json({ success: true, message: "Signed out successfully." });
  } catch (err) {
    logger.error({ err }, "Logout error");
    clearSessionCookie(res);
    res.json({ success: true, message: "Signed out." });
  }
});

router.get("/auth/me", (req, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, user: null, message: "Not authenticated." });
    return;
  }
  res.json({ success: true, user: req.user });
});

router.post("/auth/forgot-password", async (req, res) => {
  try {
    const data = parseBody(forgotPasswordSchema, req.body, res);
    if (!data) return;

    const email = data.email.toLowerCase();
    const [user] = await db
      .select({ id: usersTable.id, email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    let devResetToken: string | undefined;
    if (user) {
      const rawResetToken = generateOpaqueToken(24);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes
      await db.insert(passwordResetTokensTable).values({
        userId: user.id,
        tokenHash: hashToken(rawResetToken),
        expiresAt,
      });

      const appBase = process.env["APP_BASE_URL"] || "http://localhost:5173";
      const resetUrl = `${appBase}/auth?mode=reset&token=${encodeURIComponent(rawResetToken)}`;
      logger.info({ email: user.email, resetUrl }, "Password reset requested");

      if (process.env["NODE_ENV"] !== "production") {
        devResetToken = rawResetToken;
      }
    }

    res.json({
      success: true,
      message:
        "If an account exists for that email address, a password reset link has been prepared.",
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    logger.error({ err }, "Forgot password error");
    res.status(500).json({ success: false, message: "Could not process request." });
  }
});

router.post("/auth/reset-password", async (req, res) => {
  try {
    const data = parseBody(resetPasswordSchema, req.body, res);
    if (!data) return;

    const tokenHash = hashToken(data.token);
    const now = new Date();
    const [tokenRow] = await db
      .select()
      .from(passwordResetTokensTable)
      .where(
        and(
          eq(passwordResetTokensTable.tokenHash, tokenHash),
          gt(passwordResetTokensTable.expiresAt, now),
          isNull(passwordResetTokensTable.usedAt),
        ),
      )
      .limit(1);

    if (!tokenRow) {
      res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired.",
      });
      return;
    }

    const newHash = hashPassword(data.password);
    await db
      .update(usersTable)
      .set({ passwordHash: newHash, updatedAt: now })
      .where(eq(usersTable.id, tokenRow.userId));

    await db
      .update(passwordResetTokensTable)
      .set({ usedAt: now })
      .where(eq(passwordResetTokensTable.id, tokenRow.id));

    // Invalidate existing sessions for security
    await db.delete(sessionsTable).where(eq(sessionsTable.userId, tokenRow.userId));
    clearSessionCookie(res);

    res.json({
      success: true,
      message: "Password updated successfully. Please sign in with your new password.",
    });
  } catch (err) {
    logger.error({ err }, "Reset password error");
    res.status(500).json({ success: false, message: "Could not reset password." });
  }
});

router.post("/auth/change-password", requireAuth, async (req, res) => {
  try {
    const data = parseBody(changePasswordSchema, req.body, res);
    if (!data) return;

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.id))
      .limit(1);

    if (!user || !verifyPassword(data.currentPassword, user.passwordHash)) {
      res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
      return;
    }

    await db
      .update(usersTable)
      .set({
        passwordHash: hashPassword(data.newPassword),
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, user.id));

    res.json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    logger.error({ err }, "Change password error");
    res.status(500).json({ success: false, message: "Could not update password." });
  }
});

router.get("/auth/profile", requireAuth, async (req, res) => {
  res.json({ success: true, user: req.user });
});

async function handleUpdateProfile(req: Parameters<Parameters<IRouter["put"]>[1]>[0], res: Parameters<Parameters<IRouter["put"]>[1]>[1]) {
  try {
    const data = parseBody(updateProfileSchema, req.body, res);
    if (!data) return;

    const updateValues: Partial<typeof usersTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.firstName !== undefined) updateValues.firstName = data.firstName;
    if (data.lastName !== undefined) updateValues.lastName = data.lastName;
    if (data.age !== undefined) updateValues.age = data.age;
    if (data.bmi !== undefined) updateValues.bmi = data.bmi;
    if (data.cyclePhase !== undefined) updateValues.cyclePhase = data.cyclePhase;
    if (data.menopauseStatus !== undefined) updateValues.menopauseStatus = data.menopauseStatus;
    if (data.pcosStatus !== undefined) updateValues.pcosStatus = data.pcosStatus;
    if (data.onboardingGoals !== undefined) updateValues.onboardingGoals = data.onboardingGoals;
    if (data.cycleRegularity !== undefined) updateValues.cycleRegularity = data.cycleRegularity;
    if (data.onboardingCompleted !== undefined) updateValues.onboardingCompleted = data.onboardingCompleted;
    if (data.language !== undefined) updateValues.language = data.language;
    if (data.timezone !== undefined) updateValues.timezone = data.timezone;
    if (data.pushEnabled !== undefined) updateValues.pushEnabled = data.pushEnabled;
    if (data.pcosOptIn !== undefined) updateValues.pcosOptIn = data.pcosOptIn;
    if (data.menopauseOptIn !== undefined) updateValues.menopauseOptIn = data.menopauseOptIn;
    if (data.weightTrackingEnabled !== undefined) updateValues.weightTrackingEnabled = data.weightTrackingEnabled;

    const [updated] = await db
      .update(usersTable)
      .set(updateValues)
      .where(eq(usersTable.id, req.user!.id))
      .returning();

    if (!updated) {
      res.status(404).json({ success: false, message: "User not found." });
      return;
    }

    res.json({ success: true, user: toSafeUser(updated) });
  } catch (err) {
    logger.error({ err }, "Profile update error");
    res.status(500).json({ success: false, message: "Failed to update profile." });
  }
}

router.put("/auth/profile", requireAuth, handleUpdateProfile);
router.patch("/auth/profile", requireAuth, handleUpdateProfile);

export default router;
