export type Plan = 7 | 30 | 365;
export type Theme = "peach" | "lavender" | "mint" | "night";
export type DayKind = "task" | "riddle" | "gift" | "story";
export type DayContent = {
  number: number;
  title: string;
  text: string;
  kind: DayKind;
  answer?: string;
  photo?: string;
  openedAt?: string;
};
export type Calendar = {
  id: string;
  title: string;
  recipient: string;
  relation: string;
  interests: string[];
  plan: Plan;
  startDate: string;
  timezone: string;
  theme: Theme;
  days: DayContent[];
  photos: string[];
  story: string;
  status: "draft" | "active";
  createdAt: string;
  isExample?: boolean;
  email?: string;
  notifications?: boolean;
};
export const PLANS = [
  {
    days: 7 as Plan,
    title: "Неделя чудес",
    price: 0,
    description: "Чтобы попробовать и удивить",
    tag: "Бесплатно",
  },
  {
    days: 30 as Plan,
    title: "Месяц радости",
    price: 690,
    description: "Для большого предвкушения",
    tag: "Самый популярный",
  },
  {
    days: 365 as Plan,
    title: "Год вместе",
    price: 2490,
    description: "Маленькое счастье каждый день",
    tag: "Для самых близких",
  },
];
export const RECIPIENTS = [
  { key: "мама", label: "Маме", emoji: "🌷" },
  { key: "папа", label: "Папе", emoji: "☕" },
  { key: "муж", label: "Мужу", emoji: "🧡" },
  { key: "парень", label: "Парню", emoji: "🪐" },
  { key: "друг", label: "Другу", emoji: "✌️" },
  { key: "дочка", label: "Дочке", emoji: "🦄" },
  { key: "для себя", label: "Для себя", emoji: "🌱" },
  { key: "сюрприз", label: "Сюрприз", emoji: "🎁" },
];
export const INTERESTS = [
  "Путешествия",
  "Кино и сериалы",
  "Книги",
  "Музыка",
  "Еда и кофе",
  "Творчество",
  "Спорт",
  "Игры",
  "Природа",
  "Забота о себе",
];
export const THEMES: {
  key: Theme;
  name: string;
  color: string;
  desc: string;
}[] = [
  {
    key: "peach",
    name: "Персиковое утро",
    color: "#f7b895",
    desc: "Тёплый и солнечный",
  },
  {
    key: "lavender",
    name: "Лавандовые мечты",
    color: "#c6bbef",
    desc: "Нежный и немного волшебный",
  },
  {
    key: "mint",
    name: "Мятное настроение",
    color: "#a8cebe",
    desc: "Свежий и спокойный",
  },
  {
    key: "night",
    name: "Космическое свидание",
    color: "#373753",
    desc: "Для мечтателей и звёзд",
  },
];
export function localDate(now: Date, timezone: string): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return `${p.find((x) => x.type === "year")!.value}-${p.find((x) => x.type === "month")!.value}-${p.find((x) => x.type === "day")!.value}`;
}
export function addDays(isoDate: string, count: number) {
  const d = new Date(isoDate + "T12:00:00Z");
  if (!Number.isFinite(d.getTime())) throw new Error("Некорректная дата");
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}
export function isUnlocked(
  startDate: string,
  number: number,
  timezone: string,
  now: Date,
) {
  return (
    number >= 1 &&
    Number.isInteger(number) &&
    localDate(now, timezone) >= addDays(startDate, number - 1)
  );
}
export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) {
  return new Intl.DateTimeFormat("ru-RU", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
}
export function money(cents: number) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
export function generateDays(
  count: Plan,
  interests: string[],
  recipient: string,
): DayContent[] {
  const interest = interests[0] || "Маленькие радости";
  const prompts: Record<string, string[]> = {
    Путешествия: [
      "Составь маршрут маленького путешествия по своему городу. Найди место, где ещё не бывалось.",
      "Выбери страну мечты и приготовь её традиционное блюдо.",
    ],
    "Кино и сериалы": [
      "Выбери фильм, который ассоциируется с нашим знакомством. Устрой уютный киновечер.",
      "Вспомни любимую цитату из фильма и отправь её тому, кто поймёт без слов.",
    ],
    Книги: [
      "Прочитай главу любимой книги с чашкой чая. Выпиши одну мысль, которую хочется сохранить.",
      "Подарок себе: полчаса в книжном магазине без спешки. Выбери книгу по первой странице.",
    ],
    Музыка: [
      "Собери плейлист из пяти песен, которые напоминают о хороших моментах.",
      "Включи любимый трек и устрой маленький танцевальный перерыв.",
    ],
    "Еда и кофе": [
      "Устрой свидание с любимым кофе. Попробуй новый вкус и насладись моментом.",
      "Приготовь завтрак, который всегда поднимает тебе настроение.",
    ],
    Творчество: [
      "Нарисуй сегодняшний день тремя цветами. Здесь нет неправильных ответов.",
      "Сделай открытку своими руками и напиши на ней самое тёплое пожелание.",
    ],
    Спорт: [
      "Отправляйся на прогулку на 20 минут. Заметь три красивых детали по дороге.",
      "Попробуй пять минут мягкой растяжки под любимую музыку.",
    ],
    Игры: [
      "Устрой вечер любимой настольной игры. Сегодня важен процесс, а не победа.",
      "Придумай три забавных задания для маленького домашнего квеста.",
    ],
    Природа: [
      "Найди по дороге красивый лист, цветок или облако. Сохрани этот момент на фото.",
      "Выйди на короткую прогулку без наушников. Послушай, как звучит твой город.",
    ],
    "Забота о себе": [
      "Выдели полчаса только для себя: тёплая ванна, чай или любимая музыка.",
      "Напиши три вещи, за которые хочется поблагодарить себя сегодня.",
    ],
  };
  return Array.from({ length: count }, (_, i) => {
    const number = i + 1;
    const topic = interests[i % Math.max(1, interests.length)] || interest;
    if (i % 7 === 6)
      return {
        number,
        kind: "gift",
        title: "Сегодня можно всё!",
        text: `${recipient || "Тебя"} ждёт маленький подарок: выбери совместное занятие на выходные. Оно обязательно должно принести радость!`,
      };
    if (i % 4 === 2)
      return {
        number,
        kind: "riddle",
        title: "Маленькая загадка",
        text: "Что можно подарить другому человеку, не потеряв при этом ничего, а только став богаче?",
        answer: "Улыбку, доброе слово или внимание 🧡",
      };
    if (i % 4 === 1)
      return {
        number,
        kind: "story",
        title: "Момент, который хочется сохранить",
        text: "Вспомни один наш общий день, который до сих пор вызывает улыбку. Какая деталь была самой чудесной?",
      };
    return {
      number,
      kind: "task",
      title:
        i === 0 ? "Начнём с маленькой радости" : `Маленький момент · ${topic}`,
      text: (prompts[topic] || [
        `Сегодня выдели 20 минут любимому увлечению: ${topic.toLocaleLowerCase("ru")}. Сохрани одну идею, которой хочется поделиться.`,
        `Найди новый интересный факт по теме «${topic}» и расскажи о нём близкому человеку.`,
      ])[Math.floor(i / 4) % 2],
    };
  });
}
export function makeExample(now: Date): Calendar {
  return {
    id: "example-mom",
    title: "Маленькие радости для мамы",
    recipient: "Мама",
    relation: "мама",
    interests: ["Еда и кофе", "Природа"],
    plan: 7,
    startDate: addDays(localDate(now, "Europe/Madrid"), -2),
    timezone: "Europe/Madrid",
    theme: "peach",
    days: generateDays(7, ["Еда и кофе", "Природа"], "Мама").map((d, i) =>
      i < 2 ? { ...d, openedAt: now.toISOString() } : d,
    ),
    photos: [],
    story:
      "Мама, пусть каждый день напоминает, как сильно я тебя люблю. Этот календарь — семь маленьких поводов улыбнуться.",
    status: "active",
    createdAt: now.toISOString(),
    isExample: true,
  };
}
// randomUUID is only exposed in secure browser contexts; local HTTP preview still has getRandomValues.
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
