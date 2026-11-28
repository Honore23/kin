import { Router } from "express";
import { and, eq, sql } from "drizzle-orm";
import {
  db,
  paymentsTable,
  profilesTable,
  passesTable,
  photoCommentsTable,
  matchesTable,
  storiesTable,
  nameSearchesTable,
  popularityVotesTable,
  chatGiftsTable,
  messagesTable,
} from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";
import { createMoMoPaymentRequest } from "../lib/momoPayments.js";
import { broadcastToMatch } from "../lib/ws-manager.js";

const router = Router();

const PRODUCT_PRICES: Record<string, number> = {
  tokens_3: 1000,
  crossing_fee: 2500,
  profile_boost: 500,
  second_chance: 100,
  unblur_likes: 300,
  deck_coffee: 100,
  deck_cocktail: 200,
  secret_crush_slots: 200,
  weekend_passport: 200,
  match_revive: 200,
  story_rose: 100,
  reveal_searches: 300,
  anonymous_search: 100,
  photo_compliment: 200,
  leaderboard_rose: 100,
  leaderboard_spotlight: 300,
  gift_rose: 100,
  gift_champagne: 200,
  gift_crown: 500,
  read_peek: 100,
};

const adminIds = new Set(
  (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

// GET /payments
router.get("/payments", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.userId, userId));

  res.json(payments.map((p) => ({
    id: p.id,
    productType: p.productType,
    amountRwf: p.amountRwf,
    status: p.status,
    fulfilled: p.fulfilled ?? false,
    createdAt: p.createdAt?.toISOString() ?? new Date().toISOString(),
    completedAt: p.completedAt?.toISOString() ?? null,
  })));
});

// POST /payments/initiate — Create a pending MTN MoMo USSD payment.
router.post("/payments/initiate", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const { productType, metadata: inputMetadata } = req.body as {
    productType?: string;
    metadata?: Record<string, unknown>;
  };

  if (!productType || !PRODUCT_PRICES[productType]) {
    res.status(400).json({ error: "bad_request", message: "Invalid productType" });
    return;
  }

  const metadata: Record<string, unknown> = {};
  const isUuid = (value: unknown): value is string =>
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

  if (["second_chance", "deck_coffee", "deck_cocktail", "leaderboard_rose"].includes(productType)) {
    const targetUserId = inputMetadata?.targetUserId;
    if (!isUuid(targetUserId) || targetUserId === userId) {
      res.status(400).json({ error: "bad_request", message: "A valid targetUserId is required" });
      return;
    }

    const [target] = await db
      .select({ id: profilesTable.id })
      .from(profilesTable)
      .where(eq(profilesTable.id, targetUserId))
      .limit(1);
    if (!target) {
      res.status(404).json({ error: "not_found", message: "Target profile not found" });
      return;
    }
    metadata.targetUserId = targetUserId;
    if (productType.startsWith("deck_")) {
      metadata.note = typeof inputMetadata?.note === "string" ? inputMetadata.note.trim().slice(0, 140) : "";
    }
  }

  if (["match_revive", "gift_rose", "gift_champagne", "gift_crown", "read_peek"].includes(productType)) {
    const matchId = inputMetadata?.matchId;
    if (!isUuid(matchId)) {
      res.status(400).json({ error: "bad_request", message: "A valid matchId is required" });
      return;
    }
    const [match] = await db.select({ id: matchesTable.id })
      .from(matchesTable)
      .where(and(
        eq(matchesTable.id, matchId),
        sql`(${matchesTable.userA} = ${userId} OR ${matchesTable.userB} = ${userId})`,
      ))
      .limit(1);
    if (!match) {
      res.status(404).json({ error: "not_found", message: "Match not found" });
      return;
    }
    metadata.matchId = matchId;
  }

  if (productType === "weekend_passport") {
    const city = typeof inputMetadata?.city === "string" ? inputMetadata.city.trim().slice(0, 100) : "";
    if (!city) {
      res.status(400).json({ error: "bad_request", message: "A city is required" });
      return;
    }
    metadata.city = city;
  }

  if (productType === "story_rose") {
    const storyId = inputMetadata?.storyId;
    if (!isUuid(storyId)) {
      res.status(400).json({ error: "bad_request", message: "A valid storyId is required" });
      return;
    }
    const [story] = await db.select({ id: storiesTable.id })
      .from(storiesTable)
      .where(eq(storiesTable.id, storyId))
      .limit(1);
    if (!story) {
      res.status(404).json({ error: "not_found", message: "Story not found" });
      return;
    }
    metadata.storyId = storyId;
    metadata.messageText = typeof inputMetadata?.messageText === "string" ? inputMetadata.messageText.trim().slice(0, 140) : "";
  }

  if (productType === "photo_compliment") {
    const targetProfileId = inputMetadata?.targetProfileId;
    const commentText = typeof inputMetadata?.commentText === "string" ? inputMetadata.commentText.trim().slice(0, 100) : "";
    if (!isUuid(targetProfileId) || targetProfileId === userId || !commentText) {
      res.status(400).json({ error: "bad_request", message: "A valid target and comment are required" });
      return;
    }
    const [target] = await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, targetProfileId)).limit(1);
    if (!target) {
      res.status(404).json({ error: "not_found", message: "Target profile not found" });
      return;
    }
    metadata.targetProfileId = targetProfileId;
    metadata.commentText = commentText;
    metadata.photoUrl = typeof inputMetadata?.photoUrl === "string" ? inputMetadata.photoUrl.slice(0, 500) : "";
  }

  if (productType === "anonymous_search" && inputMetadata?.mode === "mask_history") {
    metadata.mode = "mask_history";
  }

  const amountRwf = PRODUCT_PRICES[productType]!;
  const request = await createMoMoPaymentRequest(userId, productType, amountRwf, metadata);
  res.status(202).json(request);
});

router.get("/admin/payments/pending", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  if (!adminIds.has(userId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const pending = await db
    .select({
      id: paymentsTable.id,
      userId: paymentsTable.userId,
      fullName: profilesTable.fullName,
      phoneNumber: profilesTable.phoneNumber,
      productType: paymentsTable.productType,
      amountRwf: paymentsTable.amountRwf,
      metadata: paymentsTable.metadata,
      createdAt: paymentsTable.createdAt,
    })
    .from(paymentsTable)
    .innerJoin(profilesTable, eq(paymentsTable.userId, profilesTable.id))
    .where(eq(paymentsTable.status, "pending"))
    .orderBy(paymentsTable.createdAt);

  res.json(pending);
});

router.post("/admin/payments/:paymentId/approve", requireAuth, async (req, res) => {
  const adminUserId = (req as AuthedRequest).userId;
  if (!adminIds.has(adminUserId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const { momoTransactionId } = req.body as { momoTransactionId?: string };
  if (typeof momoTransactionId !== "string" || !momoTransactionId.trim() || momoTransactionId.length > 100) {
    res.status(400).json({ error: "bad_request", message: "Invalid MoMo transaction ID" });
    return;
  }

  const paymentId = String(req.params.paymentId);
  const approved = await db.transaction(async (tx) => {
    const [payment] = await tx
      .update(paymentsTable)
      .set({
        status: "completed",
        fulfilled: true,
        momoTransactionId: momoTransactionId.trim(),
        reviewedBy: adminUserId,
        completedAt: new Date(),
      })
      .where(
        and(
          eq(paymentsTable.id, paymentId),
          eq(paymentsTable.status, "pending"),
          eq(paymentsTable.fulfilled, false),
        ),
      )
      .returning();

    if (!payment) return null;

    const metadata = payment.metadata ?? {};
    let giftEvent: { matchId: string; message: Record<string, unknown> } | null = null;
    if (payment.productType === "tokens_3") {
      await tx
        .update(profilesTable)
        .set({ tokensRemaining: sql`COALESCE(${profilesTable.tokensRemaining}, 0) + 3` })
        .where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "crossing_fee") {
      await tx.update(profilesTable).set({ crossingFeePaid: true }).where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "unblur_likes") {
      await tx
        .update(profilesTable)
        .set({ unblurredLikesUntil: new Date(Date.now() + 24 * 60 * 60 * 1000) })
        .where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "profile_boost") {
      const [profile] = await tx
        .select({ spotlightUntil: profilesTable.spotlightUntil })
        .from(profilesTable)
        .where(eq(profilesTable.id, payment.userId))
        .limit(1);
      const start = Math.max(Date.now(), profile?.spotlightUntil?.getTime() ?? 0);
      await tx
        .update(profilesTable)
        .set({ spotlightUntil: new Date(start + 24 * 60 * 60 * 1000) })
        .where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "leaderboard_spotlight") {
      const [profile] = await tx
        .select({ spotlightUntil: profilesTable.spotlightUntil })
        .from(profilesTable)
        .where(eq(profilesTable.id, payment.userId))
        .limit(1);
      const start = Math.max(Date.now(), profile?.spotlightUntil?.getTime() ?? 0);
      await tx
        .update(profilesTable)
        .set({ spotlightUntil: new Date(start + 2 * 60 * 60 * 1000) })
        .where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "leaderboard_rose") {
      const targetUserId = metadata.targetUserId;
      if (typeof targetUserId !== "string" || targetUserId === payment.userId) {
        throw new Error("Missing leaderboard vote target");
      }
      await tx.insert(popularityVotesTable).values({ voterId: payment.userId, targetId: targetUserId, points: 5 });
      await tx
        .update(profilesTable)
        .set({ popularityScore: sql`${profilesTable.popularityScore} + 5` })
        .where(eq(profilesTable.id, targetUserId));
    } else if (payment.productType === "weekend_passport") {
      const city = metadata.city;
      if (typeof city !== "string" || !city.trim()) throw new Error("Missing passport city");
      await tx
        .update(profilesTable)
        .set({ passportCity: city, passportUntil: new Date(Date.now() + 48 * 60 * 60 * 1000) })
        .where(eq(profilesTable.id, payment.userId));
    } else if (payment.productType === "match_revive") {
      const matchId = metadata.matchId;
      if (typeof matchId !== "string") throw new Error("Missing revive match");
      const [match] = await tx
        .select({ id: matchesTable.id })
        .from(matchesTable)
        .where(and(
          eq(matchesTable.id, matchId),
          sql`(${matchesTable.userA} = ${payment.userId} OR ${matchesTable.userB} = ${payment.userId})`,
        ))
        .limit(1);
      if (!match) throw new Error("Revive match is unavailable");
      await tx
        .update(matchesTable)
        .set({ expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000), isRevived: true, status: "active" })
        .where(eq(matchesTable.id, matchId));
    } else if (payment.productType === "second_chance") {
      const targetUserId = metadata.targetUserId;
      if (typeof targetUserId !== "string") throw new Error("Missing second-chance target");
      await tx
        .delete(passesTable)
        .where(and(eq(passesTable.userId, payment.userId), eq(passesTable.targetUserId, targetUserId)));
    } else if (payment.productType === "deck_coffee" || payment.productType === "deck_cocktail") {
      const targetUserId = metadata.targetUserId;
      if (typeof targetUserId !== "string") throw new Error("Missing gift target");
      const giftType = payment.productType === "deck_cocktail" ? "cocktail" : "coffee";
      const defaultNote = giftType === "cocktail" ? "Sent you a Cocktail!" : "Sent you a Coffee!";
      const note = typeof metadata.note === "string" && metadata.note.trim() ? metadata.note.trim() : defaultNote;
      await tx.insert(photoCommentsTable).values({
        senderId: payment.userId,
        targetProfileId: targetUserId,
        photoUrl: null,
        commentText: note.slice(0, 140),
        giftType,
        amountRwf: payment.amountRwf,
      });
    } else if (payment.productType === "secret_crush_slots") {
      if (payment.amountRwf !== PRODUCT_PRICES.secret_crush_slots) throw new Error("Invalid secret-crush payment");
    } else if (payment.productType === "reveal_searches") {
      await tx
        .update(nameSearchesTable)
        .set({ isUnmasked: true })
        .where(and(
          eq(nameSearchesTable.targetProfileId, payment.userId),
          eq(nameSearchesTable.isAnonymous, false),
        ));
    } else if (payment.productType === "anonymous_search") {
      if (metadata.mode === "mask_history") {
        await tx
          .update(nameSearchesTable)
          .set({ isAnonymous: true })
          .where(eq(nameSearchesTable.searcherId, payment.userId));
      } else {
        await tx
          .update(profilesTable)
          .set({ anonymousSearchCredits: sql`COALESCE(${profilesTable.anonymousSearchCredits}, 0) + 1` })
          .where(eq(profilesTable.id, payment.userId));
      }
    } else if (payment.productType === "photo_compliment") {
      const targetProfileId = metadata.targetProfileId;
      const commentText = metadata.commentText;
      if (typeof targetProfileId !== "string" || typeof commentText !== "string") {
        throw new Error("Missing compliment details");
      }
      await tx.insert(photoCommentsTable).values({
        senderId: payment.userId,
        targetProfileId,
        photoUrl: typeof metadata.photoUrl === "string" ? metadata.photoUrl : null,
        commentText: commentText.slice(0, 100),
        amountRwf: payment.amountRwf,
      });
    } else if (payment.productType === "story_rose") {
      const storyId = metadata.storyId;
      if (typeof storyId !== "string") throw new Error("Missing story for rose");
      const [story] = await tx
        .select({ userId: storiesTable.userId, mediaUrl: storiesTable.mediaUrl })
        .from(storiesTable)
        .where(eq(storiesTable.id, storyId))
        .limit(1);
      if (!story) throw new Error("Story is unavailable");
      await tx.insert(photoCommentsTable).values({
        senderId: payment.userId,
        targetProfileId: story.userId,
        photoUrl: story.mediaUrl,
        commentText: typeof metadata.messageText === "string" && metadata.messageText
          ? metadata.messageText
          : "🌹 Sent a Rose on your story!",
        giftType: "rose",
        amountRwf: payment.amountRwf,
      });
    } else if (payment.productType.startsWith("gift_")) {
      const matchId = metadata.matchId;
      if (typeof matchId !== "string") throw new Error("Missing gift match");
      const giftType = payment.productType.slice("gift_".length);
      if (!["rose", "champagne", "crown"].includes(giftType)) throw new Error("Unsupported chat gift");
      const [match] = await tx
        .select({ userA: matchesTable.userA, userB: matchesTable.userB, conversationPhase: matchesTable.conversationPhase })
        .from(matchesTable)
        .where(and(
          eq(matchesTable.id, matchId),
          sql`(${matchesTable.userA} = ${payment.userId} OR ${matchesTable.userB} = ${payment.userId})`,
        ))
        .limit(1);
      if (!match) throw new Error("Gift match is unavailable");
      const recipientId = match.userA === payment.userId ? match.userB : match.userA;
      const emoji = giftType === "rose" ? "🌹" : giftType === "champagne" ? "🥂" : "👑";
      await tx.insert(chatGiftsTable).values({
        matchId,
        senderId: payment.userId,
        recipientId,
        giftType,
        amountRwf: payment.amountRwf,
      });
      const [message] = await tx
        .insert(messagesTable)
        .values({
          matchId,
          senderId: payment.userId,
          content: `${emoji} ${giftType}`,
          phase: match.conversationPhase ?? 1,
          mediaType: "gift",
          mediaUrl: giftType,
        })
        .returning();
      giftEvent = { matchId, message: { ...message, readAt: null, deliveredAt: null } };
    } else if (payment.productType === "read_peek") {
      const matchId = metadata.matchId;
      if (typeof matchId !== "string") throw new Error("Missing read receipt match");
    } else {
      throw new Error(`Unsupported payment product: ${payment.productType}`);
    }

    return { payment, giftEvent };
  });

  if (!approved) {
    res.status(409).json({ error: "payment_not_pending" });
    return;
  }

  if (approved.giftEvent) {
    broadcastToMatch(approved.giftEvent.matchId, {
      type: "new_message",
      message: approved.giftEvent.message,
    });
  }
  res.json({
    success: true,
    paymentId: approved.payment.id,
    status: approved.payment.status,
    fulfilled: approved.payment.fulfilled,
  });
});

router.post("/admin/payments/:paymentId/reject", requireAuth, async (req, res) => {
  const adminUserId = (req as AuthedRequest).userId;
  if (!adminIds.has(adminUserId)) {
    res.status(403).json({ error: "forbidden" });
    return;
  }

  const [payment] = await db
    .update(paymentsTable)
    .set({ status: "failed", reviewedBy: adminUserId })
    .where(
      and(
        eq(paymentsTable.id, String(req.params.paymentId)),
        eq(paymentsTable.status, "pending"),
        eq(paymentsTable.fulfilled, false),
      ),
    )
    .returning({ id: paymentsTable.id, status: paymentsTable.status });

  if (!payment) {
    res.status(409).json({ error: "payment_not_pending" });
    return;
  }

  res.json({ success: true, ...payment });
});

export default router;
