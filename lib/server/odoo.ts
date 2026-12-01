import { ApiError } from "./core";
export async function odoo(
  model: string,
  method: string,
  params: Record<string, unknown>,
) {
  const origin = process.env.ODOO_URL;
  const apiKey = process.env.ODOO_API_KEY;
  if (!origin || !apiKey)
    throw new ApiError("Рассылка Odoo ещё не подключена.", 503);
  const response = await fetch(
    `${origin.replace(/\/$/, "")}/json/2/${model}/${method}`,
    {
      method: "POST",
      headers: {
        Authorization: `bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(process.env.ODOO_DATABASE
          ? { "X-Odoo-Database": process.env.ODOO_DATABASE }
          : {}),
      },
      body: JSON.stringify(params),
    },
  );
  if (!response.ok)
    throw new ApiError("Odoo временно не принял уведомление.", 502);
  return response.json();
}
export function escapeHtml(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
