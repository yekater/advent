import { z } from "zod";
import { owner, failure, body, ApiError } from "@/lib/server/core";
import { paypalFetch, completeCapture } from "@/lib/server/payments";
export async function POST(req: Request) {
  try {
    const { db, user } = await owner(req);
    const { orderId } = z
      .object({ orderId: z.string().regex(/^[A-Z0-9]{10,32}$/) })
      .parse(await body(req, 2000));
    const { data: p } = await db
      .from("payments")
      .select("*")
      .eq("provider", "paypal")
      .eq("provider_order_id", orderId)
      .eq("owner_id", user.id)
      .single();
    if (!p) throw new ApiError("Платёж не найден.", 404);
    if (p.status === "completed") return Response.json({ ok: true });
    if (p.status !== "pending")
      throw new ApiError("Этот платёж уже закрыт.", 409);
    let order = await paypalFetch(`/v2/checkout/orders/${orderId}`);
    if (order.status !== "COMPLETED")
      order = await paypalFetch(
        `/v2/checkout/orders/${orderId}/capture`,
        {},
        `capture-${p.id}`,
      );
    await completeCapture(order);
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
