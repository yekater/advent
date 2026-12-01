import { owner, failure, ownerCalendars, ApiError } from "@/lib/server/core";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await owner(req);
    const { id } = await params;
    const [calendar] = await ownerCalendars(user.id, id);
    if (!calendar) throw new ApiError("Календарь не найден.", 404);
    return Response.json(
      { calendar },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
