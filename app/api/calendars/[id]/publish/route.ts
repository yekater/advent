import {
  owner,
  failure,
  hashToken,
  randomToken,
  dbError,
} from "@/lib/server/core";
import { encryptToken } from "@/lib/server/secrets";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { db, user } = await owner(req);
    const { id } = await params;
    const token = randomToken();
    const { error } = await db.rpc("publish_calendar", {
      p_owner: user.id,
      p_id: id,
      p_hash: await hashToken(token),
      p_cipher: await encryptToken(token),
    });
    if (error) throw dbError(error.message);
    const origin = process.env.APP_ORIGIN || new URL(req.url).origin;
    return Response.json(
      { url: `${origin}/r/${token}` },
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
