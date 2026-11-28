import { Router } from "express";
import { and, eq } from "drizzle-orm";
import {
  db,
  paymentsTable,
  profilesTable,
} from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";
import { createMoMoPaymentRequest } from "../lib/momoPayments.js";

const router = Router();

const PRODUCT_PRICES: Record<string, number> = {
  marriage_room_access: 4000,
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
  const { productType } = req.body as {
    productType?: string;
  };

  if (!productType) {
    res.status(400).json({ error: "bad_request", message: "Invalid productType" });
    return;
  }

  if (productType !== "marriage_room_access") {
    res.status(410).json({ error: "payment_disabled", code: "NON_MARRIAGE_PAYMENTS_DISABLED" });
    return;
  }

  if (!PRODUCT_PRICES[productType]) {
    res.status(400).json({ error: "bad_request", message: "Invalid productType" });
    return;
  }

  const [pendingPayment] = await db
    .select({ id: paymentsTable.id })
    .from(paymentsTable)
    .where(and(
      eq(paymentsTable.userId, userId),
      eq(paymentsTable.productType, "marriage_room_access"),
      eq(paymentsTable.status, "pending"),
    ))
    .limit(1);
  if (pendingPayment) {
    res.status(409).json({ error: "payment_pending", code: "MARRIAGE_PAYMENT_PENDING" });
    return;
  }

  const amountRwf = PRODUCT_PRICES[productType]!;
  const request = await createMoMoPaymentRequest(userId, productType, amountRwf);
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
  const [requestedPayment] = await db
    .select({ productType: paymentsTable.productType })
    .from(paymentsTable)
    .where(eq(paymentsTable.id, paymentId))
    .limit(1);
  if (!requestedPayment) {
    res.status(404).json({ error: "not_found", code: "PAYMENT_NOT_FOUND" });
    return;
  }
  if (requestedPayment.productType !== "marriage_room_access") {
    res.status(410).json({ error: "payment_disabled", code: "NON_MARRIAGE_PAYMENTS_DISABLED" });
    return;
  }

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
          eq(paymentsTable.productType, "marriage_room_access"),
          eq(paymentsTable.status, "pending"),
          eq(paymentsTable.fulfilled, false),
        ),
      )
      .returning();

    if (!payment) return null;
    if (payment.amountRwf !== PRODUCT_PRICES.marriage_room_access) {
      throw new Error("Invalid marriage room payment");
    }
    const [profile] = await tx
      .select({ marriageRoomUntil: profilesTable.marriageRoomUntil })
      .from(profilesTable)
      .where(eq(profilesTable.id, payment.userId))
      .limit(1);
    if (!profile) throw new Error("Marriage room profile is unavailable");
    const accessStart = Math.max(Date.now(), profile.marriageRoomUntil?.getTime() ?? 0);
    const accessUntil = new Date(accessStart);
    accessUntil.setUTCMonth(accessUntil.getUTCMonth() + 2);
    await tx
      .update(profilesTable)
      .set({ marriageRoomUntil: accessUntil })
      .where(eq(profilesTable.id, payment.userId));

    return payment;
  });

  if (!approved) {
    res.status(409).json({ error: "payment_not_pending" });
    return;
  }

  res.json({
    success: true,
    paymentId: approved.id,
    status: approved.status,
    fulfilled: approved.fulfilled,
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
