import "server-only";

// Set ADVIENTO_YEAR for a different calendar; availability always uses server time.
export function calendarYear() {
  const year = Number(process.env.ADVIENTO_YEAR ?? "2026");
  if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new Error("ADVIENTO_YEAR no es válido");
  return year;
}

export const clues: Record<number, { lines: string[]; hint?: string }> = {
  1: { lines: ["Si algo dulce y caliente quieres encontrar,", "una pequeña pista tendrás que buscar.", "Ve donde dejamos el ruido de la calle al entrar,", "y mira dentro de aquello que te ayuda a caminar."], hint: "Busca cerca de la entrada, donde descansan tus zapatos." },
  2: { lines: ["Un gran arquitecto necesita descansar,", "antes de ponerse su sueño a diseñar.", "Ve al rincón más blando donde sueles dormir,", "con la tele de fondo queriendo seguir."] },
};
