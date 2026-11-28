import { Router } from "express";
import { and, count, eq, gt, ne } from "drizzle-orm";
import {
  db,
  interestsTable,
  nameSearchesTable,
  photoCommentsTable,
  postCommentsTable,
  postLikesTable,
  postsTable,
  profilesTable,
} from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";

const router = Router();

router.get("/notifications/unread-count", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const [profile] = await db
    .select({ activityReadAt: profilesTable.activityReadAt })
    .from(profilesTable)
    .where(eq(profilesTable.id, userId))
    .limit(1);
  const since = profile?.activityReadAt ?? new Date(0);

  const [likes, postLikes, postComments, profileComments, searches] = await Promise.all([
    db
      .select({ value: count() })
      .from(interestsTable)
      .where(and(eq(interestsTable.toUser, userId), ne(interestsTable.fromUser, userId), gt(interestsTable.createdAt, since))),
    db
      .select({ value: count() })
      .from(postLikesTable)
      .innerJoin(postsTable, eq(postLikesTable.postId, postsTable.id))
      .where(and(eq(postsTable.authorId, userId), ne(postLikesTable.userId, userId), gt(postLikesTable.createdAt, since))),
    db
      .select({ value: count() })
      .from(postCommentsTable)
      .innerJoin(postsTable, eq(postCommentsTable.postId, postsTable.id))
      .where(and(eq(postsTable.authorId, userId), ne(postCommentsTable.authorId, userId), gt(postCommentsTable.createdAt, since))),
    db
      .select({ value: count() })
      .from(photoCommentsTable)
      .where(and(eq(photoCommentsTable.targetProfileId, userId), ne(photoCommentsTable.senderId, userId), gt(photoCommentsTable.createdAt, since))),
    db
      .select({ value: count() })
      .from(nameSearchesTable)
      .where(and(
        eq(nameSearchesTable.targetProfileId, userId),
        eq(nameSearchesTable.isAnonymous, false),
        gt(nameSearchesTable.createdAt, since),
      )),
  ]);

  const unreadCount = [likes, postLikes, postComments, profileComments, searches]
    .reduce((sum, rows) => sum + Number(rows[0]?.value ?? 0), 0);
  res.json({ unreadCount });
});

router.post("/notifications/read", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const readAt = new Date();
  await db
    .update(profilesTable)
    .set({ activityReadAt: readAt })
    .where(eq(profilesTable.id, userId));
  res.json({ success: true, readAt: readAt.toISOString() });
});

export default router;
