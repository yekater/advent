import { calendarYear, clues } from "@/lib/server/adventure-days";
import { isDayOpen } from "@/lib/adventure-time";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ day: string }> }) {
  const value = (await params).day;
  const day = value === "1" ? 1 : value === "2" ? 2 : 0;
  const headers = { "Cache-Control": "private, no-store, max-age=0" };
  if (!day) return Response.json({ error: "Día no encontrado." }, { status: 404, headers });
  const year = calendarYear();
  if (!isDayOpen(day, new Date(), year)) {
    return Response.json({ locked: true, day, year }, { headers });
  }
  return Response.json({ locked: false, ...clues[day] }, { headers });
}
