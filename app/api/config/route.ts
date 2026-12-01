import { configured } from "@/lib/server/core";
export function GET() {
  const production = configured();
  return Response.json(
    {
      mode: production ? "production" : "demo",
      supabaseUrl: production ? process.env.SUPABASE_URL : undefined,
      supabaseAnonKey: production ? process.env.SUPABASE_ANON_KEY : undefined,
      paypalClientId:
        production &&
        process.env.PAYPAL_CLIENT_SECRET &&
        process.env.PAYPAL_WEBHOOK_ID
          ? process.env.PAYPAL_CLIENT_ID
          : undefined,
      payoneerEnabled: false,
      notificationsEnabled: !!(
        production &&
        process.env.ODOO_URL &&
        process.env.ODOO_API_KEY
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
