import {
  owner,
  failure,
  body,
  calendarSchema,
  storePhotos,
  ownerCalendars,
  dbError,
  ApiError,
} from "@/lib/server/core";
import { localDate } from "@/lib/calendar";
export async function GET(req: Request) {
  try {
    const { user } = await owner(req);
    return Response.json(
      { calendars: await ownerCalendars(user.id) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    const { db, user } = await owner(req);
    const c = calendarSchema.parse(await body(req));
    if (c.startDate < localDate(new Date(), c.timezone))
      throw new ApiError("Выберите сегодняшнюю или будущую дату.");
    const { data: existing } = await db
      .from("calendars")
      .select("owner_id,published_at")
      .eq("id", c.id)
      .maybeSingle();
    if (existing && (existing.owner_id !== user.id || existing.published_at))
      throw new ApiError("Календарь недоступен для изменения.", 409);
    const photoPaths = await storePhotos(c.photos, user.id);
    const { error } = await db.rpc("save_calendar", {
      p_owner: user.id,
      p_email: user.email || "",
      p_data: { ...c, photos: undefined, photoPaths },
    });
    if (error) throw dbError(error.message);
    const [calendar] = await ownerCalendars(user.id, c.id);
    return Response.json({ calendar }, { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
