import { Router, type IRouter } from "express";
import { and, desc, eq, asc } from "drizzle-orm";
import {
  db,
  communityPostsTable,
  communityCommentsTable,
  communityLikesTable,
  communitySavesTable,
  communityReportsTable,
  usersTable,
} from "@workspace/db";
import {
  communityPostSchema,
  communityCommentSchema,
  communityReportSchema,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { isUuid, paramString, parseBody } from "../lib/validation";
import { moderateText } from "../lib/moderation";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/community/posts", requireAuth, async (req, res) => {
  try {
    const category = typeof req.query["category"] === "string" ? req.query["category"] : "";
    const savedOnly = req.query["saved"] === "true";
    const mineOnly = req.query["mine"] === "true";
    const userId = req.user!.id;

    const conditions = [eq(communityPostsTable.isRemoved, false)];
    if (
      category &&
      ["periods", "pcos", "nutrition", "menopause", "general"].includes(category)
    ) {
      conditions.push(eq(communityPostsTable.category, category));
    }
    if (mineOnly) {
      conditions.push(eq(communityPostsTable.authorId, userId));
    }

    const rows = await db
      .select({
        id: communityPostsTable.id,
        category: communityPostsTable.category,
        title: communityPostsTable.title,
        body: communityPostsTable.body,
        authorId: communityPostsTable.authorId,
        authorFirstName: usersTable.firstName,
        isAnonymous: communityPostsTable.isAnonymous,
        moderationStatus: communityPostsTable.moderationStatus,
        createdAt: communityPostsTable.createdAt,
        updatedAt: communityPostsTable.updatedAt,
      })
      .from(communityPostsTable)
      .innerJoin(usersTable, eq(communityPostsTable.authorId, usersTable.id))
      .where(and(...conditions))
      .orderBy(desc(communityPostsTable.createdAt))
      .limit(100);

    const likes = await db.select().from(communityLikesTable);
    const saves = await db.select().from(communitySavesTable);
    const comments = await db
      .select({
        id: communityCommentsTable.id,
        postId: communityCommentsTable.postId,
        isRemoved: communityCommentsTable.isRemoved,
      })
      .from(communityCommentsTable)
      .where(eq(communityCommentsTable.isRemoved, false));

    const likeCounts = new Map<string, number>();
    const likedByMe = new Set<string>();
    for (const l of likes) {
      likeCounts.set(l.postId, (likeCounts.get(l.postId) ?? 0) + 1);
      if (l.userId === userId) likedByMe.add(l.postId);
    }

    const savedByMe = new Set<string>();
    for (const s of saves) {
      if (s.userId === userId) savedByMe.add(s.postId);
    }

    const commentCounts = new Map<string, number>();
    for (const c of comments) {
      commentCounts.set(c.postId, (commentCounts.get(c.postId) ?? 0) + 1);
    }

    let posts = rows
      .filter((row) => row.moderationStatus !== "removed")
      .filter((row) => row.moderationStatus !== "flagged" || row.authorId === userId)
      .map((row) => ({
        id: row.id,
        category: row.category,
        title: row.title,
        body: row.body,
        authorDisplayName: row.isAnonymous ? "Anonymous member" : row.authorFirstName,
        isAnonymous: row.isAnonymous,
        isOwner: row.authorId === userId,
        moderationStatus: row.moderationStatus,
        likeCount: likeCounts.get(row.id) ?? 0,
        commentCount: commentCounts.get(row.id) ?? 0,
        isLiked: likedByMe.has(row.id),
        isSaved: savedByMe.has(row.id),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));

    if (savedOnly) {
      posts = posts.filter((p) => p.isSaved);
    }

    res.json({ success: true, posts });
  } catch (err) {
    logger.error({ err }, "Fetch community posts error");
    res.status(500).json({ success: false, message: "Failed to load community posts." });
  }
});

router.get("/community/posts/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }
    const userId = req.user!.id;

    const [row] = await db
      .select({
        id: communityPostsTable.id,
        category: communityPostsTable.category,
        title: communityPostsTable.title,
        body: communityPostsTable.body,
        authorId: communityPostsTable.authorId,
        authorFirstName: usersTable.firstName,
        isAnonymous: communityPostsTable.isAnonymous,
        moderationStatus: communityPostsTable.moderationStatus,
        isRemoved: communityPostsTable.isRemoved,
        createdAt: communityPostsTable.createdAt,
        updatedAt: communityPostsTable.updatedAt,
      })
      .from(communityPostsTable)
      .innerJoin(usersTable, eq(communityPostsTable.authorId, usersTable.id))
      .where(and(eq(communityPostsTable.id, id), eq(communityPostsTable.isRemoved, false)))
      .limit(1);

    if (!row || (row.moderationStatus === "flagged" && row.authorId !== userId)) {
      res.status(404).json({ success: false, message: "Post not found." });
      return;
    }

    const commentRows = await db
      .select({
        id: communityCommentsTable.id,
        postId: communityCommentsTable.postId,
        authorId: communityCommentsTable.authorId,
        authorFirstName: usersTable.firstName,
        body: communityCommentsTable.body,
        isAnonymous: communityCommentsTable.isAnonymous,
        createdAt: communityCommentsTable.createdAt,
      })
      .from(communityCommentsTable)
      .innerJoin(usersTable, eq(communityCommentsTable.authorId, usersTable.id))
      .where(
        and(eq(communityCommentsTable.postId, id), eq(communityCommentsTable.isRemoved, false)),
      )
      .orderBy(asc(communityCommentsTable.createdAt));

    const likes = await db
      .select()
      .from(communityLikesTable)
      .where(eq(communityLikesTable.postId, id));
    const saves = await db
      .select()
      .from(communitySavesTable)
      .where(and(eq(communitySavesTable.postId, id), eq(communitySavesTable.userId, userId)));

    res.json({
      success: true,
      post: {
        id: row.id,
        category: row.category,
        title: row.title,
        body: row.body,
        authorDisplayName: row.isAnonymous ? "Anonymous member" : row.authorFirstName,
        isAnonymous: row.isAnonymous,
        isOwner: row.authorId === userId,
        moderationStatus: row.moderationStatus,
        likeCount: likes.length,
        commentCount: commentRows.length,
        isLiked: likes.some((l) => l.userId === userId),
        isSaved: saves.length > 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      },
      comments: commentRows.map((c) => ({
        id: c.id,
        postId: c.postId,
        body: c.body,
        authorDisplayName: c.isAnonymous ? "Anonymous member" : c.authorFirstName,
        isAnonymous: c.isAnonymous,
        isOwner: c.authorId === userId,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    logger.error({ err }, "Fetch community post error");
    res.status(500).json({ success: false, message: "Failed to load post." });
  }
});

router.post("/community/posts", requireAuth, async (req, res) => {
  try {
    const data = parseBody(communityPostSchema, req.body, res);
    if (!data) return;

    const moderation = moderateText(`${data.title}\n${data.body}`);
    if (!moderation.allowed) {
      res.status(400).json({
        success: false,
        message: moderation.reason || "This post does not meet community safety guidelines.",
      });
      return;
    }

    const [created] = await db
      .insert(communityPostsTable)
      .values({
        authorId: req.user!.id,
        category: data.category,
        title: data.title,
        body: data.body,
        isAnonymous: data.isAnonymous,
        moderationStatus: moderation.flagged ? "flagged" : "approved",
      })
      .returning();

    res.status(201).json({
      success: true,
      post: {
        id: created!.id,
        category: created!.category,
        title: created!.title,
        body: created!.body,
        authorDisplayName: created!.isAnonymous ? "Anonymous member" : req.user!.firstName,
        isAnonymous: created!.isAnonymous,
        isOwner: true,
        moderationStatus: created!.moderationStatus,
        likeCount: 0,
        commentCount: 0,
        isLiked: false,
        isSaved: false,
        createdAt: created!.createdAt,
        updatedAt: created!.updatedAt,
      },
      moderationNote: moderation.flagged ? moderation.reason : undefined,
    });
  } catch (err) {
    logger.error({ err }, "Create post error");
    res.status(500).json({ success: false, message: "Failed to publish post." });
  }
});

router.put("/community/posts/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }
    const data = parseBody(communityPostSchema, req.body, res);
    if (!data) return;

    const moderation = moderateText(`${data.title}\n${data.body}`);
    if (!moderation.allowed) {
      res.status(400).json({
        success: false,
        message: moderation.reason || "This content does not meet community guidelines.",
      });
      return;
    }

    const [updated] = await db
      .update(communityPostsTable)
      .set({
        category: data.category,
        title: data.title,
        body: data.body,
        isAnonymous: data.isAnonymous,
        moderationStatus: moderation.flagged ? "flagged" : "approved",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(communityPostsTable.id, id),
          eq(communityPostsTable.authorId, req.user!.id),
          eq(communityPostsTable.isRemoved, false),
        ),
      )
      .returning();

    if (!updated) {
      res.status(404).json({ success: false, message: "Post not found or not editable." });
      return;
    }

    res.json({ success: true, post: updated });
  } catch (err) {
    logger.error({ err }, "Update post error");
    res.status(500).json({ success: false, message: "Failed to update post." });
  }
});

router.delete("/community/posts/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }

    const deleted = await db
      .delete(communityPostsTable)
      .where(and(eq(communityPostsTable.id, id), eq(communityPostsTable.authorId, req.user!.id)))
      .returning({ id: communityPostsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Post not found or unauthorized." });
      return;
    }

    res.json({ success: true, message: "Post deleted." });
  } catch (err) {
    logger.error({ err }, "Delete post error");
    res.status(500).json({ success: false, message: "Failed to delete post." });
  }
});

router.post("/community/posts/:id/comments", requireAuth, async (req, res) => {
  try {
    const postId = paramString(req.params["id"]);
    if (!isUuid(postId)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }
    const data = parseBody(communityCommentSchema, req.body, res);
    if (!data) return;

    const moderation = moderateText(data.body);
    if (!moderation.allowed) {
      res.status(400).json({
        success: false,
        message: moderation.reason || "Comment does not meet community safety guidelines.",
      });
      return;
    }

    const [post] = await db
      .select({ id: communityPostsTable.id })
      .from(communityPostsTable)
      .where(and(eq(communityPostsTable.id, postId), eq(communityPostsTable.isRemoved, false)))
      .limit(1);

    if (!post) {
      res.status(404).json({ success: false, message: "Post not found." });
      return;
    }

    const [comment] = await db
      .insert(communityCommentsTable)
      .values({
        postId,
        authorId: req.user!.id,
        body: data.body,
        isAnonymous: data.isAnonymous,
      })
      .returning();

    res.status(201).json({
      success: true,
      comment: {
        id: comment!.id,
        postId: comment!.postId,
        body: comment!.body,
        authorDisplayName: comment!.isAnonymous ? "Anonymous member" : req.user!.firstName,
        isAnonymous: comment!.isAnonymous,
        isOwner: true,
        createdAt: comment!.createdAt,
      },
    });
  } catch (err) {
    logger.error({ err }, "Create comment error");
    res.status(500).json({ success: false, message: "Failed to post comment." });
  }
});

router.delete("/community/comments/:id", requireAuth, async (req, res) => {
  try {
    const id = paramString(req.params["id"]);
    if (!isUuid(id)) {
      res.status(400).json({ success: false, message: "Invalid comment ID." });
      return;
    }

    const deleted = await db
      .delete(communityCommentsTable)
      .where(
        and(eq(communityCommentsTable.id, id), eq(communityCommentsTable.authorId, req.user!.id)),
      )
      .returning({ id: communityCommentsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ success: false, message: "Comment not found or unauthorized." });
      return;
    }

    res.json({ success: true, message: "Comment deleted." });
  } catch (err) {
    logger.error({ err }, "Delete comment error");
    res.status(500).json({ success: false, message: "Failed to delete comment." });
  }
});

router.post("/community/posts/:id/like", requireAuth, async (req, res) => {
  try {
    const postId = paramString(req.params["id"]);
    if (!isUuid(postId)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }

    const existing = await db
      .select()
      .from(communityLikesTable)
      .where(
        and(eq(communityLikesTable.postId, postId), eq(communityLikesTable.userId, req.user!.id)),
      )
      .limit(1);

    if (existing[0]) {
      await db
        .delete(communityLikesTable)
        .where(
          and(eq(communityLikesTable.postId, postId), eq(communityLikesTable.userId, req.user!.id)),
        );
    } else {
      await db.insert(communityLikesTable).values({ postId, userId: req.user!.id });
    }

    const likes = await db
      .select()
      .from(communityLikesTable)
      .where(eq(communityLikesTable.postId, postId));

    res.json({
      success: true,
      isLiked: !existing[0],
      likeCount: likes.length,
    });
  } catch (err) {
    logger.error({ err }, "Like toggle error");
    res.status(500).json({ success: false, message: "Failed to update like." });
  }
});

router.post("/community/posts/:id/save", requireAuth, async (req, res) => {
  try {
    const postId = paramString(req.params["id"]);
    if (!isUuid(postId)) {
      res.status(400).json({ success: false, message: "Invalid post ID." });
      return;
    }

    const existing = await db
      .select()
      .from(communitySavesTable)
      .where(
        and(eq(communitySavesTable.postId, postId), eq(communitySavesTable.userId, req.user!.id)),
      )
      .limit(1);

    if (existing[0]) {
      await db
        .delete(communitySavesTable)
        .where(
          and(eq(communitySavesTable.postId, postId), eq(communitySavesTable.userId, req.user!.id)),
        );
    } else {
      await db.insert(communitySavesTable).values({ postId, userId: req.user!.id });
    }

    res.json({ success: true, isSaved: !existing[0] });
  } catch (err) {
    logger.error({ err }, "Save toggle error");
    res.status(500).json({ success: false, message: "Failed to update saved state." });
  }
});

router.post("/community/reports", requireAuth, async (req, res) => {
  try {
    const data = parseBody(communityReportSchema, req.body, res);
    if (!data) return;

    await db.insert(communityReportsTable).values({
      reporterId: req.user!.id,
      targetType: data.targetType,
      targetId: data.targetId,
      reason: data.reason,
      details: data.details,
    });

    // Auto-flag posts that reach 3 reports for moderation review
    if (data.targetType === "post") {
      const reports = await db
        .select({ id: communityReportsTable.id })
        .from(communityReportsTable)
        .where(
          and(
            eq(communityReportsTable.targetType, "post"),
            eq(communityReportsTable.targetId, data.targetId),
          ),
        );
      if (reports.length >= 3) {
        await db
          .update(communityPostsTable)
          .set({ moderationStatus: "flagged" })
          .where(eq(communityPostsTable.id, data.targetId));
      }
    }

    res.status(201).json({
      success: true,
      message: "Thank you. Your report has been submitted for moderation review.",
    });
  } catch (err) {
    logger.error({ err }, "Community report error");
    res.status(500).json({ success: false, message: "Failed to submit report." });
  }
});

export default router;
