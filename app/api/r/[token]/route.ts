import { service, failure, hashToken, dbError, body } from "@/lib/server/core";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const { data, error } = await service().rpc("recipient_calendar", {
      p_hash: await hashToken(token),
    });
    if (error) throw dbError(error.message);
    return Response.json(
      { calendar: data },
      {
        headers: {
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const { consent } = z
      .object({ consent: z.boolean() })
      .parse(await body(req, 1000));
    const { error } = await service().rpc("set_recipient_consent", {
      p_hash: await hashToken(token),
      p_consent: consent,
    });
    if (error) throw dbError(error.message);
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
