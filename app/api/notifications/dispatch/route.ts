import { service, failure, ApiError } from "@/lib/server/core";
import { odoo, escapeHtml } from "@/lib/server/odoo";
import { decryptToken } from "@/lib/server/secrets";
// Call via an external scheduler every 10 minutes. No browser or creator form sends mail.
export async function POST(req: Request) {
  try {
    const expected = process.env.NOTIFICATIONS_CRON_SECRET;
    if (!expected || req.headers.get("authorization") !== `Bearer ${expected}`)
      throw new ApiError("Нет доступа.", 401);
    if (!process.env.ODOO_URL || !process.env.ODOO_API_KEY)
      throw new ApiError("Odoo ещё не подключён.", 503);
    const db = service();
    const { data: jobs, error } = await db.rpc("claim_notification_jobs", {
      p_limit: 20,
    });
    if (error) throw new ApiError("Очередь временно недоступна.", 503);
    let sent = 0;
    for (const job of jobs || []) {
      try {
        const { data: c } = await db
          .from("calendars")
          .select("*,recipients(*)")
          .eq("id", job.calendar_id)
          .single();
        if (
          !c ||
          !c.published_at ||
          !c.recipients.consented_at ||
          c.recipients.unsubscribed_at ||
          !c.recipients.wants_notifications
        ) {
          await db
            .from("notification_jobs")
            .update({
              status: "dead",
              last_error: "consent_or_calendar_inactive",
            })
            .eq("id", job.id)
            .eq("lease_token", job.lease_token);
          continue;
        }
        const token = await decryptToken(c.share_token_cipher);
        const origin = process.env.APP_ORIGIN;
        if (!origin) throw new Error("missing_origin");
        const link = `${origin}/r/${token}`;
        const messageId = `<dates-${job.id}@${new URL(origin).hostname}>`;
        let odooId = job.odoo_id;
        // Search by stable message_id before creation: retries after a lost response find the same mail.
        if (!odooId) {
          const found = (await odoo("mail.mail", "search_read", {
            domain: [["message_id", "=", messageId]],
            fields: ["id", "state"],
            limit: 1,
          })) as { id: number; state: string }[];
          if (found.length) odooId = found[0].id;
          else {
            const created = await odoo("mail.mail", "create", {
              vals_list: [
                {
                  subject: `${c.recipients.display_name}, день ${job.day_number}: внутри что-то хорошее`,
                  email_from: process.env.ODOO_FROM_EMAIL,
                  email_to: c.recipients.email,
                  message_id: messageId,
                  auto_delete: false,
                  body_html: `<p>Сегодня доступен новый сюрприз в календаре «${escapeHtml(c.title)}».</p><p><a href="${escapeHtml(link)}">Открыть маленькую радость</a></p><p>Настроить или отключить напоминания можно внутри календаря.</p>`,
                },
              ],
            });
            odooId = Array.isArray(created) ? created[0] : created;
          }
          const { error: saveError } = await db
            .from("notification_jobs")
            .update({ odoo_id: odooId })
            .eq("id", job.id)
            .eq("lease_token", job.lease_token);
          if (saveError) throw new Error("persist_odoo_id");
        }
        const mail = (await odoo("mail.mail", "read", {
          ids: [odooId],
          fields: ["state"],
        })) as { state: string }[];
        if (mail[0]?.state !== "sent")
          await odoo("mail.mail", "send", { ids: [odooId] });
        const { error: finishError } = await db
          .from("notification_jobs")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
            lease_until: null,
            last_error: null,
          })
          .eq("id", job.id)
          .eq("lease_token", job.lease_token);
        if (finishError) throw new Error("persist_sent");
        sent++;
      } catch {
        await db
          .from("notification_jobs")
          .update({
            status: job.attempts >= 5 ? "dead" : "ready",
            not_before: new Date(
              Date.now() + 2 ** job.attempts * 60000,
            ).toISOString(),
            lease_until: null,
            last_error: "delivery_failed",
          })
          .eq("id", job.id)
          .eq("lease_token", job.lease_token);
      }
    }
    return Response.json({ claimed: jobs?.length || 0, sent });
  } catch (e) {
    return failure(e);
  }
}
