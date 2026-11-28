import { Router } from "express";
import { and, eq, desc, or } from "drizzle-orm";
import { db, matchesTable, messagesTable, profilesTable, reportsTable } from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";

const router = Router();

// POST /reports
router.post("/reports", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const { reportedUserId, matchId, reason, details } = req.body as {
    reportedUserId?: string;
    matchId?: string;
    reason?: string;
    details?: string;
  };

  if (!reportedUserId || !reason) {
    res.status(400).json({ error: "bad_request", message: "reportedUserId and reason are required" });
    return;
  }

  const validReasons = ["exploitation", "wrong_intent", "harassment", "fake_profile", "underage", "other"];
  if (reportedUserId === userId || !validReasons.includes(reason)) {
    res.status(400).json({ error: "bad_request", message: "Invalid reason" });
    return;
  }

  const [target] = await db
    .select({ id: profilesTable.id })
    .from(profilesTable)
    .where(eq(profilesTable.id, reportedUserId))
    .limit(1);
  if (!target) {
    res.status(404).json({ error: "not_found", message: "Reported user not found" });
    return;
  }

  let reportDetails = details ?? "";
  if (matchId) {
    const [match] = await db
      .select({ userA: matchesTable.userA, userB: matchesTable.userB })
      .from(matchesTable)
      .where(and(
        eq(matchesTable.id, String(matchId)),
        or(eq(matchesTable.userA, userId), eq(matchesTable.userB, userId)),
      ))
      .limit(1);
    if (!match || (match.userA === userId ? match.userB : match.userA) !== reportedUserId) {
      res.status(400).json({ error: "bad_request", message: "Invalid report conversation" });
      return;
    }

    try {
      const recentMessages = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.matchId, String(matchId)))
        .orderBy(desc(messagesTable.createdAt))
        .limit(30);

      if (recentMessages.length > 0) {
        const snapshot = recentMessages
          .reverse()
          .map((m) => `[${m.createdAt?.toISOString()}] ${m.senderId === userId ? "Reporter" : "Reported"}: ${m.deletedAt ? "[DELETED]" : m.content}`)
          .join("\n");
        reportDetails = reportDetails
          ? `${reportDetails}\n\n--- Chat Snapshot (Last 30 Messages) ---\n${snapshot}`
          : `--- Chat Snapshot (Last 30 Messages) ---\n${snapshot}`;
      }
    } catch (snapErr) {
      console.warn("Failed to capture chat snapshot for report:", snapErr);
    }
  }

  await db.insert(reportsTable).values({
    reporterId: userId,
    reportedId: reportedUserId,
    reason,
    details: reportDetails || null,
  });

  res.status(201).json({ submitted: true });
});

export default router;
