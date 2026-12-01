import { z } from "zod";
import { owner, failure, body, ApiError } from "@/lib/server/core";
import { provider, price } from "@/lib/server/payments";
export async function POST(req: Request) {
  try {
    const { db, user } = await owner(req);
    const input = z
      .object({
        calendarId: z.string().uuid(),
        provider: z.enum(["paypal", "payoneer", "stripe"]),
      })
      .parse(await body(req, 2000));
    if (input.provider !== "paypal")
      throw new ApiError("Этот платёжный провайдер ещё не подключён.", 503);
    const { data: c, error } = await db
      .from("calendars")
      .select("*")
      .eq("id", input.calendarId)
      .eq("owner_id", user.id)
      .single();
    if (error || !c) throw new ApiError("Календарь не найден.", 404);
    const { data: paid } = await db
      .from("payments")
      .select("id")
      .eq("calendar_id", c.id)
      .eq("status", "completed")
      .maybeSingle();
    if (paid) throw new ApiError("Этот календарь уже оплачен.", 409);
    const amount = price(c.plan);
    const { data: payment, error: beginError } = await db.rpc("begin_payment", {
      p_owner: user.id,
      p_calendar: c.id,
      p_provider: input.provider,
    });
    if (beginError)
      throw new ApiError(
        "Не удалось начать оплату. Календарь может быть уже оплачен.",
        409,
      );
    if (!payment) throw new ApiError("Не удалось начать оплату.", 503);
    if (payment.amount_cents !== amount)
      throw new ApiError("Некорректная сумма платежа.", 409);
    if (payment.provider_order_id)
      return Response.json({ orderId: payment.provider_order_id });
    const origin = process.env.APP_ORIGIN || new URL(req.url).origin;
    const result = await provider(input.provider).create({
      paymentId: payment.id,
      idempotencyKey: payment.idempotency_key,
      calendarId: c.id,
      amountCents: payment.amount_cents,
      currency: "EUR",
      returnUrl: `${origin}/?payment=return`,
      cancelUrl: `${origin}/?payment=cancel`,
    });
    const { error: saveError } = await db
      .from("payments")
      .update({ provider_order_id: result.orderId })
      .eq("id", payment.id);
    if (saveError)
      throw new ApiError(
        "Проверьте статус платежа перед повторной попыткой.",
        503,
      );
    return Response.json(result);
  } catch (e) {
    return failure(e);
  }
}
