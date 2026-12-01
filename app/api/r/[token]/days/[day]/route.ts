import {
  service,
  failure,
  hashToken,
  dbError,
  photoUrl,
  ApiError,
} from "@/lib/server/core";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string; day: string }> },
) {
  try {
    const { token, day } = await params;
    const number = Number(day);
    if (!Number.isInteger(number) || number < 1 || number > 365)
      throw new ApiError("Такого дня нет.", 404);
    const { data, error } = await service().rpc("open_calendar_day", {
      p_hash: await hashToken(token),
      p_number: number,
    });
    if (error) throw dbError(error.message);
    const { photoPath, ...content } = data;
    return Response.json(
      { day: { ...content, photo: await photoUrl(photoPath) } },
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
