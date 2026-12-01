import { ApiError, service, dbError } from "./core";
import { PLANS } from "../calendar";
export type Provider = "paypal" | "payoneer" | "stripe";
export type PaymentIntent = {
  paymentId: string;
  idempotencyKey: string;
  calendarId: string;
  amountCents: number;
  currency: "EUR";
  returnUrl: string;
  cancelUrl: string;
};
export type CheckoutResult = { orderId: string; approvalUrl?: string };
export interface PaymentProvider {
  create(input: PaymentIntent): Promise<CheckoutResult>;
}
const base = () =>
  process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
export async function paypalFetch(
  path: string,
  body?: unknown,
  requestId?: string,
) {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET)
    throw new ApiError("PayPal ещё не подключён.", 503);
  const auth = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(process.env.PAYPAL_CLIENT_ID + ":" + process.env.PAYPAL_CLIENT_SECRET)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!auth.ok) throw new ApiError("Не удалось подключиться к PayPal.", 502);
  const { access_token } = (await auth.json()) as { access_token: string };
  const response = await fetch(`${base()}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
      ...(requestId ? { "PayPal-Request-Id": requestId } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok)
    throw new ApiError(
      "PayPal не подтвердил операцию. Проверьте статус перед повторной попыткой.",
      502,
    );
  return response.json() as Promise<PayPalOrder>;
}
type PayPalOrder = {
  id: string;
  status?: string;
  verification_status?: string;
  links?: { rel: string; href: string }[];
  purchase_units?: {
    payments?: {
      captures?: {
        id: string;
        status: string;
        amount: { value: string; currency_code: string };
      }[];
    };
  }[];
};
class PayPalProvider implements PaymentProvider {
  async create(input: PaymentIntent) {
    const order = await paypalFetch(
      "/v2/checkout/orders",
      {
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: input.paymentId,
            custom_id: input.calendarId,
            amount: {
              currency_code: input.currency,
              value: (input.amountCents / 100).toFixed(2),
            },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              return_url: input.returnUrl,
              cancel_url: input.cancelUrl,
              user_action: "PAY_NOW",
            },
          },
        },
      },
      input.idempotencyKey,
    );
    return {
      orderId: order.id,
      approvalUrl: order.links?.find(
        (l) => l.rel === "payer-action" || l.rel === "approve",
      )?.href,
    };
  }
}
// Payoneer Checkout requires merchant onboarding and the contracted API/SDK.
// Register the approved implementation here; no generic Payoneer payout endpoint is used as checkout.
class PayoneerProvider implements PaymentProvider {
  async create(_input: PaymentIntent): Promise<CheckoutResult> {
    throw new ApiError(
      "Payoneer Checkout ещё не подключён для этого бизнес-аккаунта.",
      503,
    );
  }
}
class StripeProvider implements PaymentProvider {
  async create(_input: PaymentIntent): Promise<CheckoutResult> {
    throw new ApiError("Stripe ещё не подключён.", 503);
  }
}
const providers: Record<Provider, PaymentProvider> = {
  paypal: new PayPalProvider(),
  payoneer: new PayoneerProvider(),
  stripe: new StripeProvider(),
};
export function provider(name: Provider) {
  return providers[name];
}
export function price(plan: number) {
  const cents = PLANS.find((p) => p.days === plan)?.price;
  if (!cents) throw new ApiError("Этот календарь бесплатный.");
  return cents;
}
export function cents(value: string) {
  if (!/^\d+\.\d{2}$/.test(value))
    throw new ApiError("Некорректная сумма платежа.");
  const [whole, fraction] = value.split(".");
  return Number(whole) * 100 + Number(fraction);
}
export async function completeCapture(order: PayPalOrder, eventId?: string) {
  const units = order.purchase_units || [];
  if (order.status !== "COMPLETED" || units.length !== 1)
    throw new ApiError("Платёж ещё не завершён.", 409);
  const captures = units[0].payments?.captures || [];
  if (captures.length !== 1 || captures[0].status !== "COMPLETED")
    throw new ApiError("Платёж ещё не подтверждён.", 409);
  const capture = captures[0];
  const { error } = await service().rpc("apply_payment_event", {
    p_event_id: eventId || `capture:${capture.id}`,
    p_event_type: "PAYMENT.CAPTURE.COMPLETED",
    p_order: order.id,
    p_capture: capture.id,
    p_cents: cents(capture.amount.value),
    p_currency: capture.amount.currency_code,
    p_status: "completed",
  });
  if (error) throw dbError(error.message);
  return capture;
}
