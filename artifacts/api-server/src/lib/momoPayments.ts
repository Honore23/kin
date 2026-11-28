import { db, paymentsTable } from "@workspace/db";

export async function createMoMoPaymentRequest(
  userId: string,
  productType: string,
  amountRwf: number,
  metadata: Record<string, unknown> = {},
) {
  const [payment] = await db
    .insert(paymentsTable)
    .values({
      userId,
      productType,
      amountRwf,
      status: "pending",
      fulfilled: false,
      metadata,
    })
    .returning();

  if (!payment) {
    throw new Error("Failed to create MoMo payment request");
  }

  return {
    paymentId: payment.id,
    productType,
    amountRwf,
    status: payment.status,
    fulfilled: false,
    ussdDialerUrl: `tel:*182*8*1*623507*${amountRwf}%23`,
  };
}
