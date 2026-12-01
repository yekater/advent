"use client";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { Calendar, PLANS, money } from "@/lib/calendar";
import Modal from "./Modal";
export default function LiveCheckout({
  calendar,
  config,
  request,
  notify,
  onClose,
  onPaid,
}: {
  calendar: Calendar;
  config: { paypalClientId?: string; payoneerEnabled?: boolean };
  request: (
    path: string,
    options?: RequestInit,
  ) => Promise<{ orderId?: string; approvalUrl?: string }>;
  notify: (m: string) => void;
  onClose: () => void;
  onPaid: () => void;
}) {
  return (
    <Modal label="Оплата календаря" onClose={onClose}>
      <div className="info-modal">
        <span className="info-emoji">🎁</span>
        <h2>Ещё больше маленьких радостей</h2>
        <p>
          {calendar.plan} дней ·{" "}
          {money(PLANS.find((p) => p.days === calendar.plan)!.price)} · разовая
          оплата
        </p>
        {config.paypalClientId ? (
          <PayPalScriptProvider
            options={{
              clientId: config.paypalClientId,
              currency: "EUR",
              intent: "capture",
            }}
          >
            <PayPalButtons
              createOrder={async () => {
                const d = await request("/api/payments/create", {
                  method: "POST",
                  body: JSON.stringify({
                    calendarId: calendar.id,
                    provider: "paypal",
                  }),
                });
                if (!d.orderId)
                  throw new Error("Не удалось создать заказ PayPal.");
                return d.orderId;
              }}
              onApprove={async (data) => {
                await request("/api/payments/capture", {
                  method: "POST",
                  body: JSON.stringify({ orderId: data.orderID }),
                });
                onPaid();
              }}
              onError={() =>
                notify(
                  "Не удалось завершить оплату. Проверьте статус перед повторной попыткой.",
                )
              }
            />
          </PayPalScriptProvider>
        ) : (
          <div className="soft-note">
            PayPal ещё не подключён. Календарь сохранён как черновик.
          </div>
        )}
        <button
          type="button"
          className="secondary-button"
          disabled={!config.payoneerEnabled}
          onClick={async () => {
            try {
              const d = await request("/api/payments/create", {
                method: "POST",
                body: JSON.stringify({
                  calendarId: calendar.id,
                  provider: "payoneer",
                }),
              });
              if (!d.approvalUrl)
                throw new Error("Не удалось создать запрос Payoneer.");
              window.location.assign(d.approvalUrl);
            } catch (e) {
              notify(e instanceof Error ? e.message : "Платёж недоступен");
            }
          }}
        >
          Оплатить через Payoneer
        </button>
        <p className="field-hint">
          Payoneer Checkout доступен после одобрения бизнес-аккаунта и настройки
          серверного адаптера.
        </p>
      </div>
    </Modal>
  );
}
