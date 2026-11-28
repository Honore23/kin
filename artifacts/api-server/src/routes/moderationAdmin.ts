import { Router } from "express";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import {
  accountAppealsTable,
  db,
  postsTable,
  profilesTable,
  reportsTable,
} from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";
import { getStorageAdmin } from "../lib/storage.js";

const router = Router();
const adminIds = new Set(
  (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

function isAdmin(userId: string): boolean {
  return adminIds.has(userId);
}

async function signPostPhoto(storage: ReturnType<typeof getStorageAdmin>, path: string): Promise<string | null> {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (!storage) return null;
  const { data, error } = await storage.storage.from("post-photos").createSignedUrl(path, 300);
  return error ? null : data?.signedUrl ?? null;
}

router.get("/admin/status", requireAuth, async (req, res) => {
  res.json({ isAdmin: isAdmin((req as AuthedRequest).userId) });
});

router.get("/admin/analytics/users", requireAuth, async (req, res) => {
  if (!isAdmin((req as AuthedRequest).userId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const firstDay = new Date(today);
  firstDay.setUTCDate(firstDay.getUTCDate() - 29);
  const dayExpression = sql<string>`to_char(${profilesTable.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;

  const [{ totalUsers }] = await db
    .select({ totalUsers: count() })
    .from(profilesTable);
  const dailyRows = await db
    .select({ day: dayExpression, newUsers: count() })
    .from(profilesTable)
    .where(gte(profilesTable.createdAt, firstDay))
    .groupBy(dayExpression)
    .orderBy(dayExpression);

  const newUsersByDay = new Map(dailyRows.map((row) => [row.day, row.newUsers]));
  const totalRecentRegistrations = dailyRows.reduce((total, row) => total + row.newUsers, 0);
  let runningTotal = totalUsers - totalRecentRegistrations;
  const points = Array.from({ length: 30 }, (_, offset) => {
    const date = new Date(firstDay);
    date.setUTCDate(firstDay.getUTCDate() + offset);
    const day = date.toISOString().slice(0, 10);
    runningTotal += newUsersByDay.get(day) ?? 0;
    return { date: day, userCount: runningTotal };
  });

  res.json({
    totalUsers,
    points,
    updatedAt: new Date().toISOString(),
  });
});

router.get("/admin/posts/pending", requireAuth, async (req, res) => {
  if (!isAdmin((req as AuthedRequest).userId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  const pending = await db
    .select({
      id: postsTable.id,
      authorId: postsTable.authorId,
      authorName: profilesTable.fullName,
      text: postsTable.text,
      photoPaths: postsTable.photoPaths,
      createdAt: postsTable.createdAt,
    })
    .from(postsTable)
    .innerJoin(profilesTable, eq(postsTable.authorId, profilesTable.id))
    .where(eq(postsTable.moderationStatus, "pending"))
    .orderBy(desc(postsTable.createdAt))
    .limit(100);

  const storage = getStorageAdmin();
  const reviewed = await Promise.all(pending.map(async ({ photoPaths, ...post }) => {
    if (!photoPaths?.length) return { ...post, photoUrls: [] as string[] };
    const photoUrls = await Promise.all(photoPaths.map((path) => signPostPhoto(storage, path)));
    if (photoUrls.some((url) => !url)) return null;
    return {
      ...post,
      photoUrls: photoUrls.filter((url): url is string => url !== null),
    };
  }));
  if (reviewed.some((post) => post === null)) {
    res.status(503).json({ error: "post_media_unavailable" });
    return;
  }
  res.json(reviewed);
});

router.post("/admin/posts/:postId/review", requireAuth, async (req, res) => {
  const reviewerId = (req as AuthedRequest).userId;
  if (!isAdmin(reviewerId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  const { decision, banAccount } = req.body as { decision?: string; banAccount?: boolean };
  if (
    (decision !== "approve" && decision !== "reject") ||
    (banAccount !== undefined && typeof banAccount !== "boolean") ||
    (banAccount && decision !== "reject")
  ) {
    res.status(400).json({ error: "invalid_review" });
    return;
  }

  const postId = String(req.params.postId);
  const reviewed = await db.transaction(async (tx) => {
    const [post] = await tx
      .update(postsTable)
      .set({
        moderationStatus: decision === "approve" ? "approved" : "rejected",
        hidden: decision !== "approve",
      })
      .where(and(eq(postsTable.id, postId), eq(postsTable.moderationStatus, "pending")))
      .returning({ id: postsTable.id, authorId: postsTable.authorId });
    if (!post) return null;
    if (banAccount) {
      await tx
        .update(profilesTable)
        .set({ accountStatus: "banned", profileActive: false })
        .where(eq(profilesTable.id, post.authorId));
    }
    return post;
  });
  if (!reviewed) {
    res.status(409).json({ error: "post_not_pending" });
    return;
  }
  res.json({ success: true, postId: reviewed.id, status: decision === "approve" ? "approved" : "rejected" });
});

router.get("/admin/reports", requireAuth, async (req, res) => {
  if (!isAdmin((req as AuthedRequest).userId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const pending = await db
    .select({
      id: reportsTable.id,
      reporterId: reportsTable.reporterId,
      reportedId: reportsTable.reportedId,
      reportedName: profilesTable.fullName,
      postId: reportsTable.postId,
      postText: postsTable.text,
      photoPaths: postsTable.photoPaths,
      reason: reportsTable.reason,
      details: reportsTable.details,
      status: reportsTable.status,
      createdAt: reportsTable.createdAt,
    })
    .from(reportsTable)
    .leftJoin(profilesTable, eq(reportsTable.reportedId, profilesTable.id))
    .leftJoin(postsTable, eq(reportsTable.postId, postsTable.id))
    .where(eq(reportsTable.status, "pending"))
    .orderBy(desc(reportsTable.createdAt))
    .limit(100);

  const storage = getStorageAdmin();
  const reviewed = await Promise.all(
    pending.map(async ({ photoPaths, ...report }) => {
      if (!photoPaths?.length) return { ...report, photoUrls: [] as string[] };
      const photoUrls = await Promise.all(photoPaths.map((path) => signPostPhoto(storage, path)));
      if (photoUrls.some((url) => !url)) return null;
      return {
        ...report,
        photoUrls: photoUrls.filter((url): url is string => url !== null),
      };
    }),
  );
  if (reviewed.some((report) => report === null)) {
    res.status(503).json({ error: "report_media_unavailable" });
    return;
  }
  res.json(reviewed);
});

router.post("/admin/reports/:reportId/review", requireAuth, async (req, res) => {
  const reviewerId = (req as AuthedRequest).userId;
  if (!isAdmin(reviewerId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const { decision, banAccount } = req.body as { decision?: string; banAccount?: boolean };
  if ((decision !== "confirm" && decision !== "dismiss") || (banAccount !== undefined && typeof banAccount !== "boolean")) {
    res.status(400).json({ error: "invalid_review" });
    return;
  }
  if (banAccount && decision !== "confirm") {
    res.status(400).json({ error: "ban_requires_confirmed_report" });
    return;
  }

  const reportId = String(req.params.reportId);
  const outcome = await db.transaction(async (tx) => {
    const [report] = await tx
      .update(reportsTable)
      .set({
        status: decision === "confirm" ? "confirmed" : "dismissed",
        reviewedBy: reviewerId,
        resolvedAt: new Date(),
      })
      .where(and(eq(reportsTable.id, reportId), eq(reportsTable.status, "pending")))
      .returning({ id: reportsTable.id, reportedId: reportsTable.reportedId, postId: reportsTable.postId });

    if (!report) return null;

    if (decision === "confirm" && report.postId) {
      await tx
        .update(postsTable)
        .set({ hidden: true, moderationStatus: "rejected" })
        .where(eq(postsTable.id, report.postId));
    }
    if (banAccount && report.reportedId) {
      await tx
        .update(profilesTable)
        .set({ accountStatus: "banned", profileActive: false })
        .where(eq(profilesTable.id, report.reportedId));
    }

    return report;
  });

  if (!outcome) {
    res.status(409).json({ error: "report_not_pending" });
    return;
  }
  res.json({ success: true, reportId: outcome.id, status: decision === "confirm" ? "confirmed" : "dismissed" });
});

router.post("/account-appeals", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const explanation = (req.body as { explanation?: string }).explanation?.trim();
  if (!explanation || explanation.length < 10 || explanation.length > 1000) {
    res.status(400).json({ error: "invalid_explanation" });
    return;
  }

  const [profile] = await db
    .select({ accountStatus: profilesTable.accountStatus })
    .from(profilesTable)
    .where(eq(profilesTable.id, userId))
    .limit(1);
  if (!profile || profile.accountStatus !== "banned") {
    res.status(403).json({ error: "appeal_not_available" });
    return;
  }

  const [existing] = await db
    .select({ id: accountAppealsTable.id })
    .from(accountAppealsTable)
    .where(and(eq(accountAppealsTable.userId, userId), eq(accountAppealsTable.status, "pending")))
    .limit(1);
  if (existing) {
    res.status(409).json({ error: "appeal_already_pending" });
    return;
  }

  const [appeal] = await db
    .insert(accountAppealsTable)
    .values({ userId, explanation })
    .returning({ id: accountAppealsTable.id, status: accountAppealsTable.status });

  res.status(201).json(appeal);
});

router.get("/account-appeals/mine", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const [appeal] = await db
    .select({
      id: accountAppealsTable.id,
      status: accountAppealsTable.status,
      reviewNote: accountAppealsTable.reviewNote,
      createdAt: accountAppealsTable.createdAt,
      reviewedAt: accountAppealsTable.reviewedAt,
    })
    .from(accountAppealsTable)
    .where(eq(accountAppealsTable.userId, userId))
    .orderBy(desc(accountAppealsTable.createdAt))
    .limit(1);
  res.json(appeal ?? null);
});

router.get("/admin/account-appeals", requireAuth, async (req, res) => {
  if (!isAdmin((req as AuthedRequest).userId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const appeals = await db
    .select({
      id: accountAppealsTable.id,
      userId: accountAppealsTable.userId,
      fullName: profilesTable.fullName,
      explanation: accountAppealsTable.explanation,
      status: accountAppealsTable.status,
      createdAt: accountAppealsTable.createdAt,
    })
    .from(accountAppealsTable)
    .innerJoin(profilesTable, eq(accountAppealsTable.userId, profilesTable.id))
    .where(eq(accountAppealsTable.status, "pending"))
    .orderBy(desc(accountAppealsTable.createdAt))
    .limit(100);

  res.json(appeals);
});

router.post("/admin/account-appeals/:appealId/review", requireAuth, async (req, res) => {
  const reviewerId = (req as AuthedRequest).userId;
  if (!isAdmin(reviewerId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const { decision, reviewNote } = req.body as { decision?: string; reviewNote?: string };
  if (
    (decision !== "uphold" && decision !== "reinstate") ||
    (reviewNote !== undefined && (typeof reviewNote !== "string" || reviewNote.length > 1000))
  ) {
    res.status(400).json({ error: "invalid_review" });
    return;
  }

  const appealId = String(req.params.appealId);
  const reviewed = await db.transaction(async (tx) => {
    const [appeal] = await tx
      .update(accountAppealsTable)
      .set({
        status: decision === "reinstate" ? "reinstated" : "upheld",
        reviewedBy: reviewerId,
        reviewNote: reviewNote?.trim() || null,
        reviewedAt: new Date(),
      })
      .where(and(eq(accountAppealsTable.id, appealId), eq(accountAppealsTable.status, "pending")))
      .returning({ id: accountAppealsTable.id, userId: accountAppealsTable.userId });

    if (!appeal) return null;
    if (decision === "reinstate") {
      await tx
        .update(profilesTable)
        .set({ accountStatus: "active", profileActive: true })
        .where(eq(profilesTable.id, appeal.userId));
    }
    return appeal;
  });

  if (!reviewed) {
    res.status(409).json({ error: "appeal_not_pending" });
    return;
  }
  res.json({ success: true, appealId: reviewed.id, status: decision === "reinstate" ? "reinstated" : "upheld" });
});

export default router;
