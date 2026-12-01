import { createClient } from "@supabase/supabase-js";
import { z, ZodError } from "zod";
import { Calendar, DayContent, DayKind } from "../calendar";
export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export function configured() {
  return !!(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}
export function service() {
  if (!configured())
    throw new ApiError(
      "Хранилище ещё не подключено. Воспользуйтесь локальной мастерской.",
      503,
    );
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function owner(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw new ApiError("Войдите в аккаунт.", 401);
  const db = service();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user)
    throw new ApiError("Войдите в аккаунт ещё раз.", 401);
  return { db, user: data.user };
}
export function failure(e: unknown) {
  if (e instanceof ApiError)
    return Response.json(
      { error: e.message },
      { status: e.status, headers: { "Cache-Control": "no-store" } },
    );
  if (e instanceof ZodError)
    return Response.json(
      {
        error: "Проверьте поля формы.",
        fields: e.issues.map((x) => x.path.join(".")),
      },
      { status: 400 },
    );
  return Response.json(
    { error: "Не удалось выполнить запрос. Попробуйте позже." },
    { status: 500 },
  );
}
export function dbError(message: string) {
  if (message.includes("DAY_LOCKED"))
    return new ApiError("Это окошко ещё закрыто.", 403);
  if (message.includes("PAYMENT_REQUIRED"))
    return new ApiError("Сначала нужно подтвердить оплату календаря.", 402);
  if (message.includes("NOT_FOUND"))
    return new ApiError(
      "Календарь не найден или ссылка больше не действует.",
      404,
    );
  if (message.includes("PUBLISHED_IMMUTABLE"))
    return new ApiError(
      "Опубликованный календарь нельзя менять. Создайте новую копию.",
      409,
    );
  if (message.includes("PAYMENT_LOCKED"))
    return new ApiError(
      "Календарь зафиксирован для оплаты. Дождитесь завершения платежа.",
      409,
    );
  return new ApiError("Не удалось сохранить изменения.", 400);
}
export async function body(request: Request, max = 14_000_000) {
  const raw = await request.text();
  if (raw.length > max) throw new ApiError("Слишком большой запрос.", 413);
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError("Некорректный JSON.");
  }
}
export async function hashToken(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token))
    throw new ApiError("Ссылка недействительна.", 404);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
export const daySchema = z.object({
  number: z.number().int().min(1).max(365),
  title: z.string().trim().min(1).max(120),
  text: z.string().trim().min(1).max(4000),
  kind: z.enum(["task", "riddle", "gift", "story"]),
  answer: z.string().max(500).optional(),
});
export const calendarSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(100),
    recipient: z.string().trim().min(1).max(60),
    relation: z.string().min(1).max(50),
    interests: z.array(z.string().max(50)).min(1).max(25),
    plan: z.union([z.literal(7), z.literal(30), z.literal(365)]),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((v) => {
        const d = new Date(v + "T12:00:00Z");
        return (
          Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
        );
      }),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }),
    theme: z.enum(["peach", "lavender", "mint", "night"]),
    story: z.string().max(2000),
    photos: z.array(z.string().max(4_000_000)).max(7),
    days: z.array(daySchema).min(7).max(365),
    email: z.union([z.string().email().max(254), z.literal("")]).optional(),
    notifications: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.days.length !== v.plan || v.days.some((d, i) => d.number !== i + 1))
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Нужна последовательность дней 1..plan",
        path: ["days"],
      });
    if (v.notifications && !v.email)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Нужен email",
        path: ["email"],
      });
  });
export async function photoUrl(path: string | null) {
  if (!path) return undefined;
  const { data, error } = await service()
    .storage.from("calendar-photos")
    .createSignedUrl(path, 300);
  if (error) throw new ApiError("Не удалось загрузить фотографию.", 503);
  return data.signedUrl;
}
export async function storePhotos(photos: string[], ownerId: string) {
  const db = service();
  const paths: string[] = [];
  for (const photo of photos) {
    if (!photo.startsWith("data:")) {
      let path = "";
      try {
        const url = new URL(photo);
        const root = new URL(process.env.SUPABASE_URL!);
        if (url.origin !== root.origin) throw new Error();
        path = decodeURIComponent(
          url.pathname.split("/calendar-photos/")[1] || "",
        );
      } catch {
        throw new ApiError("Недопустимая фотография.");
      }
      if (!path.startsWith(ownerId + "/") || path.includes(".."))
        throw new ApiError("Недопустимая фотография.");
      paths.push(path);
      continue;
    }
    const match = photo.match(
      /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/,
    );
    if (!match) throw new ApiError("Поддерживаются JPG, PNG и WebP.");
    const raw = atob(match[2]);
    if (raw.length > 8 * 1024 * 1024)
      throw new ApiError("Фото должно быть меньше 8 МБ.");
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    const valid =
      match[1] === "jpeg"
        ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : match[1] === "png"
          ? bytes[0] === 137 &&
            bytes[1] === 80 &&
            bytes[2] === 78 &&
            bytes[3] === 71
          : String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
            String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
    if (!valid) throw new ApiError("Файл не является изображением.");
    const path = `${ownerId}/${crypto.randomUUID()}.${match[1] === "jpeg" ? "jpg" : match[1]}`;
    const { error } = await db.storage
      .from("calendar-photos")
      .upload(path, bytes, { contentType: `image/${match[1]}`, upsert: false });
    if (error) throw new ApiError("Не удалось сохранить фото.", 503);
    paths.push(path);
  }
  return paths;
}
export async function ownerCalendars(
  ownerId: string,
  id?: string,
): Promise<Calendar[]> {
  const db = service();
  let q = db
    .from("calendars")
    .select("*,recipients(*),calendar_days(*),payments(status)")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (id) q = q.eq("id", id);
  const { data, error } = await q;
  if (error) throw new ApiError("Не удалось загрузить календари.", 503);
  return await Promise.all(
    (data || []).map(async (c) => ({
      id: c.id,
      title: c.title,
      recipient: c.recipients.display_name,
      relation: c.recipients.relation,
      interests: c.recipients.interests,
      plan: c.plan,
      startDate: c.start_date,
      timezone: c.timezone,
      theme: c.theme,
      story: c.story,
      photos: (
        await Promise.all((c.photo_paths || []).map((p: string) => photoUrl(p)))
      ).filter(Boolean) as string[],
      days: c.calendar_days
        .sort(
          (a: { number: number }, b: { number: number }) => a.number - b.number,
        )
        .map(
          (
            d: {
              number: number;
              title: string;
              body: string;
              kind: DayKind;
              answer: string | null;
              opened_at: string | null;
            },
          ): DayContent => ({
          number: d.number,
          title: d.title,
          text: d.body,
          kind: d.kind,
          answer: d.answer || undefined,
          openedAt: d.opened_at || undefined,
        })),
      status:
        c.plan === 7 ||
        c.payments.some(
          (p: { status: string }) => p.status === "completed",
        )
          ? "active"
          : "draft",
      createdAt: c.created_at,
      email: c.recipients.email || "",
      notifications: c.recipients.wants_notifications,
    })),
  );
}
