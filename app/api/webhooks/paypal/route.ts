import { failure, body, ApiError, service, dbError } from "@/lib/server/core";
import { paypalFetch, completeCapture } from "@/lib/server/payments";
export async function POST(req: Request) {
  try {
    if (!process.env.PAYPAL_WEBHOOK_ID)
      throw new ApiError("Webhook не настроен.", 503);
    const event = await body(req, 1_000_000);
    const verification = await paypalFetch(
      "/v1/notifications/verify-webhook-signature",
      {
        auth_algo: req.headers.get("paypal-auth-algo"),
        cert_url: req.headers.get("paypal-cert-url"),
        transmission_id: req.headers.get("paypal-transmission-id"),
        transmission_sig: req.headers.get("paypal-transmission-sig"),
        transmission_time: req.headers.get("paypal-transmission-time"),
        webhook_id: process.env.PAYPAL_WEBHOOK_ID,
        webhook_event: event,
      },
    );
    if (verification.verification_status !== "SUCCESS")
      throw new ApiError("Подпись webhook недействительна.", 401);
    if (typeof event.id !== "string")
      throw new ApiError("Некорректное событие.");
    const resource = event.resource;
    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const orderId = resource.supplementary_data?.related_ids?.order_id;
      if (!orderId) throw new ApiError("В событии нет order_id.");
      const order = await paypalFetch(
        `/v2/checkout/orders/${encodeURIComponent(orderId)}`,
      );
      await completeCapture(order, event.id);
    }
    if (
      ["PAYMENT.CAPTURE.REFUNDED", "PAYMENT.CAPTURE.REVERSED"].includes(
        event.event_type,
      )
    ) {
      const db = service();
      const captureId =
        resource.supplementary_data?.related_ids?.capture_id ||
        resource.links
          ?.find((l: { rel: string; href: string }) => l.rel === "up")
          ?.href?.split("/")
          .pop() ||
        resource.id;
      const { data: p } = await db
        .from("payments")
        .select("*")
        .eq("provider", "paypal")
        .eq("capture_id", captureId)
        .maybeSingle();
      if (!p)
        throw new ApiError(
          "Платёж ещё не синхронизирован. Повторите событие.",
          409,
        );
      const { error } = await db.rpc("apply_payment_event", {
        p_event_id: event.id,
        p_event_type: event.event_type,
        p_order: p.provider_order_id,
        p_capture: p.capture_id,
        p_cents: p.amount_cents,
        p_currency: p.currency,
        p_status: event.event_type.endsWith("REFUNDED")
          ? "refunded"
          : "reversed",
      });
      if (error) throw dbError(error.message);
    }
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
