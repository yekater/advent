"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  Plus,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Heart,
  Sparkles,
  Gift,
  LayoutGrid,
  Lightbulb,
  CircleHelp,
  Crown,
  Bell,
  Search,
  Check,
  Link2,
  Copy,
  Pencil,
  Clock,
  Globe,
  Mail,
  ShieldCheck,
  X,
  LogOut,
  Download,
  BookOpen,
  Menu,
  Loader2,
} from "lucide-react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  Calendar,
  DayContent,
  newId,
  PLANS,
  makeExample,
  localDate,
  formatDate,
  addDays,
  isUnlocked,
  money,
} from "@/lib/calendar";
import CalendarWizard from "./CalendarWizard";
import DayWindow from "./DayWindow";
import Modal from "./Modal";
import LiveCheckout from "./LiveCheckout";
type Config = {
  mode: "demo" | "production";
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  paypalClientId?: string;
  payoneerEnabled?: boolean;
  notificationsEnabled?: boolean;
};
const storageKey = "dates.advent.calendars.v1";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <i />
        <i />
        <i />
        <i>✦</i>
      </span>
      <b>
        даты<span>.</span>
      </b>
    </span>
  );
}
function GiftArt({ small = false }: { small?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <div
      className={`gift-scene ${small ? "small-scene" : ""}`}
      aria-hidden="true"
    >
      <div className="scene-orbit orbit-one" />
      <div className="scene-orbit orbit-two" />
      <span className="scene-spark spark-one">✦</span>
      <span className="scene-spark spark-two">✧</span>
      <span className="scene-spark spark-three">✳</span>
      <motion.div
        className="scene-calendar"
        animate={reduced ? {} : { y: [0, -9, 0], rotate: [-11, -8, -11] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="calendar-ring ring-one" />
        <span className="calendar-ring ring-two" />
        <small>СЧАСТЬЕ — ЭТО</small>
        <strong>сегодня</strong>
        <span className="calendar-sun">☀</span>
      </motion.div>
      <motion.div
        className="gift-box gift-purple"
        animate={reduced ? {} : { y: [0, -7, 0], rotate: [-11, -8, -11] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <i className="bow bow-one" />
        <i className="bow bow-two" />
        <div className="gift-lid" />
        <div className="gift-ribbon" />
        <span>♡</span>
      </motion.div>
      <motion.div
        className="gift-box gift-orange"
        animate={reduced ? {} : { y: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <i className="bow bow-one" />
        <i className="bow bow-two" />
        <div className="gift-lid" />
        <div className="gift-ribbon" />
        <span>✦</span>
      </motion.div>
      <div className="floating-love">
        <span>🧡</span>
        <div>
          <b>Маленькие сюрпризы.</b>
          <small>Большие чувства.</small>
        </div>
      </div>
      <span className="scene-dot dot-one" />
      <span className="scene-dot dot-two" />
    </div>
  );
}
function Confetti() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <motion.i
          key={i}
          style={{
            background: ["#f07a51", "#b7a2e0", "#a1c8b2", "#f5cc69"][i % 4],
            left: `${(i * 37) % 100}%`,
            borderRadius: i % 3 === 0 ? "50%" : "2px",
          }}
          initial={{ y: -20, opacity: 1, rotate: 0 }}
          animate={{
            y: 550,
            opacity: [1, 1, 0],
            rotate: i % 2 === 0 ? 400 : -320,
            x: (i % 2 === 0 ? 1 : -1) * (20 + i * 3),
          }}
          transition={{
            duration: 2 + (i % 4) * 0.25,
            delay: (i % 6) * 0.05,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}
export default function AdventApp({
  recipientToken,
}: {
  recipientToken?: string;
}) {
  const [view, setView] = useState("calendars"),
    [filter, setFilter] = useState("all"),
    [search, setSearch] = useState(""),
    [calendars, setCalendars] = useState<Calendar[]>([]),
    [selected, setSelected] = useState<Calendar | null>(null),
    [wizard, setWizard] = useState<Calendar | "new" | null>(null),
    [reward, setReward] = useState<DayContent | null>(null),
    [answer, setAnswer] = useState(false),
    [toast, setToast] = useState(""),
    [info, setInfo] = useState<string | null>(null),
    [account, setAccount] = useState(false),
    [authEmail, setAuthEmail] = useState(""),
    [authBusy, setAuthBusy] = useState(false),
    [accessToken, setAccessToken] = useState<string | null>(null),
    [userEmail, setUserEmail] = useState(""),
    [config, setConfig] = useState<Config>({ mode: "demo" }),
    [ready, setReady] = useState(false),
    [clock, setClock] = useState<Date | null>(null),
    [page, setPage] = useState(0),
    [descending, setDescending] = useState(true),
    [mobileMenu, setMobileMenu] = useState(false),
    [shareLink, setShareLink] = useState(""),
    [shareBusy, setShareBusy] = useState(false),
    [checkout, setCheckout] = useState<Calendar | null>(null),
    [consent, setConsent] = useState(false),
    [opening, setOpening] = useState(false),
    [loadingRecipient, setLoadingRecipient] = useState(!!recipientToken),
    [recipientError, setRecipientError] = useState("");
  const supabase = useRef<SupabaseClient | null>(null),
    clockRef = useRef<{ epoch: number; mono: number } | null>(null),
    toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }, []);
  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(path, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...options.headers,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось выполнить запрос");
      return data;
    },
    [accessToken],
  );
  useEffect(() => {
    let live = true;
    async function sync() {
      try {
        const r = await fetch("/api/time", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const data = (await r.json()) as { now: string };
        const epoch = Date.parse(data.now);
        if (!Number.isFinite(epoch)) throw new Error();
        clockRef.current = { epoch, mono: performance.now() };
        if (live) setClock(new Date(epoch));
      } catch {
        clockRef.current = null;
        if (live) setClock(null);
      }
    }
    sync();
    const refresh = setInterval(sync, 60000);
    const tick = setInterval(() => {
      if (live && clockRef.current)
        setClock(
          new Date(
            clockRef.current.epoch + performance.now() - clockRef.current.mono,
          ),
        );
    }, 15000);
    return () => {
      live = false;
      clearInterval(refresh);
      clearInterval(tick);
    };
  }, []);
  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;
    async function init() {
      try {
        const response = await fetch("/api/config");
        const c = (await response.json()) as Config;
        if (!mounted) return;
        setConfig(c);
        if (c.mode === "production" && c.supabaseUrl && c.supabaseAnonKey) {
          const client = createClient(c.supabaseUrl, c.supabaseAnonKey);
          supabase.current = client;
          const { data: listener } = client.auth.onAuthStateChange(
            (_event, session) => {
              if (!mounted) return;
              setAccessToken(session?.access_token || null);
              setUserEmail(session?.user.email || "");
            },
          );
          unsubscribe = () => listener.subscription.unsubscribe();
          const { data } = await client.auth.getSession();
          if (mounted) {
            setAccessToken(data.session?.access_token || null);
            setUserEmail(data.session?.user.email || "");
          }
        }
      } catch {}
    }
    init();
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, []);
  useEffect(() => {
    if (recipientToken) {
      setReady(true);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : null;
      setCalendars(Array.isArray(parsed) ? parsed : [makeExample(new Date())]);
    } catch {
      setCalendars([makeExample(new Date())]);
    }
    setReady(true);
  }, [recipientToken]);
  useEffect(() => {
    if (ready && !recipientToken && !accessToken) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(calendars));
      } catch {
        notify(
          "Недостаточно места в браузере. Удалите часть фотографий или скачайте резервную копию.",
        );
      }
    }
  }, [calendars, ready, recipientToken, accessToken, notify]);
  useEffect(() => {
    if (!accessToken || recipientToken) return;
    request("/api/calendars")
      .then((d) => setCalendars(d.calendars))
      .catch((e) => notify(e.message));
  }, [accessToken, recipientToken, request, notify]);
  useEffect(() => {
    if (!recipientToken) return;
    request(`/api/r/${recipientToken}`)
      .then((d) => {
        setSelected(d.calendar);
        setLoadingRecipient(false);
      })
      .catch((e) => {
        setRecipientError(e.message);
        setLoadingRecipient(false);
      });
  }, [recipientToken, request]);
  useEffect(() => {
    setPage(0);
    setReward(null);
    setAnswer(false);
  }, [selected?.id]);
  async function saveCalendar(c: Calendar) {
    if (accessToken) {
      const { calendar } = await request("/api/calendars", {
        method: "POST",
        body: JSON.stringify(c),
      });
      c = calendar;
    } else {
      const future = [...calendars.filter((x) => x.id !== c.id), c];
      try {
        localStorage.setItem(storageKey, JSON.stringify(future));
      } catch {
        throw new Error(
          "Фото занимают слишком много места. Удалите несколько или выберите меньшие изображения.",
        );
      }
    }
    setCalendars((prev) => [c, ...prev.filter((x) => x.id !== c.id)]);
    setWizard(null);
    setSelected(c);
    notify(
      c.status === "draft"
        ? "Черновик сохранён. Все ваши идеи на месте."
        : "Календарь создан. Маленькие чудеса начинаются!",
    );
  }
  async function openDay(day: DayContent) {
    if (!selected || opening) return;
    if (!clock) {
      notify("Проверяем время сервера. Попробуйте через несколько секунд.");
      return;
    }
    if (!isUnlocked(selected.startDate, day.number, selected.timezone, clock)) {
      notify(
        `Этот сюрприз откроется ${formatDate(addDays(selected.startDate, day.number - 1))}. Ожидание — часть волшебства.`,
      );
      return;
    }
    setOpening(true);
    try {
      let openedDay = day;
      if (recipientToken) {
        openedDay = (
          await request(`/api/r/${recipientToken}/days/${day.number}`, {
            method: "POST",
          })
        ).day;
      } else if (accessToken && !selected.isExample) {
        notify(
          "Вы видите предпросмотр создателя. Отправьте опубликованную ссылку получателю.",
        );
      }
      const updated = {
        ...selected,
        days: selected.days.map((d) =>
          d.number === day.number
            ? { ...d, openedAt: new Date().toISOString() }
            : d,
        ),
      };
      setSelected(updated);
      if (!recipientToken && !accessToken)
        setCalendars((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c)),
        );
      setAnswer(false);
      setReward(openedDay);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Сюрприз пока недоступен");
    } finally {
      setOpening(false);
    }
  }
  async function share() {
    if (!selected) return;
    if (!accessToken) {
      setInfo("share-demo");
      return;
    }
    if (selected.plan !== 7 && selected.status === "draft") {
      setCheckout(selected);
      return;
    }
    setShareBusy(true);
    try {
      const d = await request(`/api/calendars/${selected.id}/publish`, {
        method: "POST",
      });
      setShareLink(d.url);
      setInfo("share");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Не удалось создать ссылку");
    } finally {
      setShareBusy(false);
    }
  }
  function backup() {
    if (!selected) return;
    const blob = new Blob([JSON.stringify(selected, null, 2)], {
      type: "application/json",
    });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `dates-${selected.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    notify("Календарь сохранён в файл.");
  }
  async function signIn() {
    if (!supabase.current) {
      notify(
        "Для входа нужно подключить Supabase. Сейчас доступна локальная мастерская.",
      );
      return;
    }
    setAuthBusy(true);
    const { error } = await supabase.current.auth.signInWithOtp({
      email: authEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    setAuthBusy(false);
    if (error) notify(error.message);
    else notify("Письмо со ссылкой для входа отправлено.");
  }
  function template(kind: string) {
    const now = localDate(clock || new Date(), "Europe/Madrid");
    const relation =
      kind === "self" ? "для себя" : kind === "distance" ? "парень" : "друг";
    const interests =
      kind === "self"
        ? ["Забота о себе"]
        : kind === "distance"
          ? ["Музыка", "Кино и сериалы"]
          : ["Игры", "Еда и кофе"];
    setWizard({
      id: newId(),
      title:
        kind === "self"
          ? "7 дней заботы о себе"
          : kind === "distance"
            ? "Ближе, даже на расстоянии"
            : "До твоего дня рождения",
      recipient: "",
      relation,
      interests,
      plan: 7,
      startDate: now,
      timezone: "Europe/Madrid",
      theme:
        kind === "self" ? "mint" : kind === "distance" ? "lavender" : "peach",
      days: [],
      photos: [],
      story: "",
      status: "draft",
      createdAt: new Date().toISOString(),
    });
  }
  const nav = (v: string) => {
    setView(v);
    setSelected(null);
    setMobileMenu(false);
  };
  const opened = selected?.days.filter((d) => d.openedAt).length || 0;
  const filtered = calendars
    .filter(
      (c) =>
        (filter === "all" ||
          (filter === "active" && c.status === "active") ||
          (filter === "draft" && c.status === "draft")) &&
        `${c.title} ${c.recipient}`
          .toLocaleLowerCase()
          .includes(search.toLocaleLowerCase()),
    )
    .sort((a, b) =>
      descending
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt),
    );
  return (
    <div className={`app-shell ${recipientToken ? "recipient-shell" : ""}`}>
      {!recipientToken && (
        <>
          <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
            <button
              type="button"
              className="brand-button"
              onClick={() => nav("calendars")}
              aria-label="На главную"
            >
              <Brand />
            </button>
            <div className="sidebar-divider" />
            <span className="nav-label">ВАША МАСТЕРСКАЯ</span>
            <nav aria-label="Основная навигация">
              <button
                type="button"
                className={view === "calendars" ? "active" : ""}
                onClick={() => nav("calendars")}
              >
                <LayoutGrid size={19} /> Мои календари{" "}
                <span className="nav-count">{calendars.length}</span>
              </button>
              <button
                type="button"
                className={view === "inspiration" ? "active" : ""}
                onClick={() => nav("inspiration")}
              >
                <Lightbulb size={19} /> Вдохновение{" "}
                <span className="tiny-spark">✦</span>
              </button>
              <button
                type="button"
                className={view === "pricing" ? "active" : ""}
                onClick={() => nav("pricing")}
              >
                <Crown size={19} /> Форматы и тарифы
              </button>
            </nav>
            <div className="sidebar-promo">
              <span className="promo-doodle">✳</span>
              <b>
                Хороший день
                <br />
                можно подарить.
              </b>
              <p>И даже не один.</p>
              <button type="button" onClick={() => setWizard("new")}>
                Попробовать бесплатно <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="sidebar-bottom">
              <button type="button" onClick={() => nav("how")}>
                <CircleHelp size={18} /> Как всё устроено{" "}
                <ArrowUpRight size={15} />
              </button>
              <span>
                Сделано для тёплых моментов <Heart size={12} />
              </span>
            </div>
          </aside>
          {mobileMenu && (
            <button
              className="mobile-scrim"
              aria-label="Закрыть меню"
              onClick={() => setMobileMenu(false)}
            />
          )}
        </>
      )}
      <div className="main-shell">
        <header className="topbar">
          {recipientToken ? (
            <Brand />
          ) : (
            <>
              <button
                type="button"
                className="icon-button mobile-menu-button"
                aria-expanded={mobileMenu}
                aria-label="Открыть меню"
                onClick={() => setMobileMenu(!mobileMenu)}
              >
                <Menu size={22} />
              </button>
              <div className="breadcrumb">
                Мастерская <ChevronRight size={13} />{" "}
                <b>
                  {selected
                    ? "Календарь"
                    : view === "calendars"
                      ? "Мои календари"
                      : view === "inspiration"
                        ? "Вдохновение"
                        : view === "pricing"
                          ? "Форматы и тарифы"
                          : "Как всё устроено"}
                </b>
              </div>
            </>
          )}
          <div className="topbar-right">
            <span className="today-label">
              <span />{" "}
              {clock
                ? new Intl.DateTimeFormat("ru-RU", {
                    day: "numeric",
                    month: "long",
                    timeZone: "Europe/Madrid",
                  }).format(clock)
                : "Хороший день для чуда"}
            </span>
            {!recipientToken && (
              <>
                <button
                  type="button"
                  className="icon-button notification-button"
                  aria-label="Уведомления"
                  onClick={() => setInfo("notifications")}
                >
                  <Bell size={19} />
                  <i />
                </button>
                <button
                  type="button"
                  className="user-avatar"
                  aria-label="Мой аккаунт"
                  onClick={() => setAccount(true)}
                >
                  {userEmail ? userEmail.slice(0, 1).toUpperCase() : "Я"}
                </button>
              </>
            )}
          </div>
        </header>
        <main className="main-content">
          {loadingRecipient ? (
            <div className="empty-state">
              <Loader2 className="spin" />
              <h2>Находим ваши сюрпризы…</h2>
            </div>
          ) : recipientError ? (
            <div className="empty-state">
              <Gift size={36} />
              <h2>Календарь пока недоступен</h2>
              <p>{recipientError}</p>
              <Link className="primary-button" href="/">
                В мастерскую <ArrowRight size={17} />
              </Link>
            </div>
          ) : selected ? (
            <>
              <div className="calendar-detail-top">
                {!recipientToken ? (
                  <button
                    type="button"
                    className="back-button"
                    onClick={() => setSelected(null)}
                  >
                    <ArrowLeft size={16} /> К моим календарям
                  </button>
                ) : (
                  <span className="eyebrow">ДЛЯ ВАС, С ЛЮБОВЬЮ</span>
                )}
                <span className="status-badge">
                  {recipientToken
                    ? "Личный календарь"
                    : selected.isExample
                      ? "Попробуйте на примере"
                      : selected.status === "draft"
                        ? "Черновик"
                        : "Ваш календарь"}
                </span>
              </div>
              <section className={`calendar-hero theme-${selected.theme}`}>
                <span className="detail-ornament" aria-hidden="true">
                  ✳
                </span>
                <div>
                  <span className="section-kicker">
                    КАЖДЫЙ ДЕНЬ — ПОВОД УЛЫБНУТЬСЯ
                  </span>
                  <h1>{selected.title}</h1>
                  <p>
                    {selected.story ||
                      `${selected.recipient}, маленькие сюрпризы собраны с большой любовью.`}
                  </p>
                  <div className="detail-tags">
                    <span>
                      <CalendarDays size={14} />{" "}
                      {formatDate(selected.startDate)} —{" "}
                      {formatDate(
                        addDays(selected.startDate, selected.plan - 1),
                      )}
                    </span>
                    <span>
                      <Globe size={14} /> {selected.timezone}
                    </span>
                  </div>
                </div>
                <div className="detail-gift">🎁</div>
              </section>
              <div className="calendar-tools">
                <div className="detail-progress">
                  <span className="small-heart">
                    <Heart size={18} />
                  </span>
                  <div>
                    <b>
                      {opened} из {selected.plan} маленьких радостей
                    </b>
                    <span>У каждого сюрприза — своё время</span>
                  </div>
                  <div
                    className="progress-ring"
                    style={{
                      background: `conic-gradient(#ec805f ${(opened / selected.plan) * 360}deg,#ece9e2 0)`,
                    }}
                  >
                    <i>{Math.round((opened / selected.plan) * 100)}%</i>
                  </div>
                </div>
                {!recipientToken && (
                  <div className="detail-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setWizard({
                          ...selected,
                          isExample: selected.isExample,
                        })
                      }
                    >
                      <Pencil size={15} /> Изменить
                    </button>
                    <button
                      type="button"
                      className="primary-button"
                      disabled={shareBusy}
                      onClick={share}
                    >
                      <Link2 size={16} />{" "}
                      {shareBusy
                        ? "Создаём ссылку…"
                        : selected.status === "draft" && selected.plan !== 7
                          ? "Оплата и публикация"
                          : "Подарить календарь"}
                    </button>
                  </div>
                )}
              </div>
              {!clock && (
                <p role="status" className="soft-note">
                  <Clock size={16} /> Проверяем время сервера. Окошки станут
                  доступны после проверки.
                </p>
              )}
              <div className="day-grid-heading">
                <h2>
                  Внутри — что-то хорошее <Sparkles size={21} />
                </h2>
                <span>
                  <span className="legend-dot" /> Можно открыть сегодня
                </span>
              </div>
              <div className={`days-grid theme-${selected.theme}`}>
                {selected.days.slice(page * 28, page * 28 + 28).map((d) => (
                  <DayWindow
                    key={d.number}
                    number={d.number}
                    date={formatDate(
                      addDays(selected.startDate, d.number - 1),
                      { day: "numeric", month: "short" },
                    )}
                    unlocked={
                      !!clock &&
                      isUnlocked(
                        selected.startDate,
                        d.number,
                        selected.timezone,
                        clock,
                      )
                    }
                    opened={!!d.openedAt}
                    today={
                      !!clock &&
                      localDate(clock, selected.timezone) ===
                        addDays(selected.startDate, d.number - 1)
                    }
                    kind={d.kind}
                    onOpen={() => openDay(d)}
                    onLocked={() =>
                      notify(
                        `День ${d.number} откроется ${formatDate(addDays(selected.startDate, d.number - 1))} в 00:00 (${selected.timezone}).`,
                      )
                    }
                  />
                ))}
              </div>
              {selected.plan > 28 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={page === 0}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft size={16} /> Назад
                  </button>
                  <span>
                    {page * 28 + 1}–{Math.min((page + 1) * 28, selected.plan)}{" "}
                    из {selected.plan}
                  </span>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={(page + 1) * 28 >= selected.plan}
                    onClick={() => setPage(page + 1)}
                  >
                    Дальше <ChevronRight size={16} />
                  </button>
                </div>
              )}
              <div className="calendar-footnote">
                <ShieldCheck size={15} />
                <span>
                  {recipientToken
                    ? "Новое окошко открывается в полночь по часовому поясу календаря."
                    : accessToken
                      ? "Предпросмотр создателя. Получатель увидит только доступные дни."
                      : "Демонстрация: календарь хранится в этом браузере. Для защищённой ссылки нужен подключённый сервер хранения."}
                </span>
              </div>
              {recipientToken && (
                <button
                  type="button"
                  className="secondary-button recipient-notify"
                  onClick={() => setInfo("recipient-notify")}
                >
                  <Bell size={16} /> Настроить напоминания
                </button>
              )}
            </>
          ) : view === "calendars" ? (
            <>
              <section className="welcome-hero">
                <div className="hero-copy">
                  <span className="hero-label">
                    <span /> У КАЖДОГО ЧУДА ЕСТЬ СВОЯ ДАТА
                  </span>
                  <h1>
                    Радость начинается
                    <br />с <em>ожидания.</em>
                    <span className="heading-spark">✦</span>
                  </h1>
                  <p>
                    Соберите маленькие сюрпризы в один большой подарок.
                    <br className="desktop-br" /> Для близких. Для себя. Просто
                    так.
                  </p>
                  <div className="hero-cta">
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setWizard("new")}
                    >
                      <Plus size={18} /> Создать календарь{" "}
                      <ArrowUpRight size={18} />
                    </button>
                    <span>
                      <Gift size={15} /> Первые 7 дней — бесплатно
                    </span>
                  </div>
                </div>
                <GiftArt />
              </section>
              <section className="calendars-section">
                <div className="section-heading">
                  <div>
                    <h2>
                      Мои календари{" "}
                      <span>
                        {calendars.length.toString().padStart(2, "0")}
                      </span>
                    </h2>
                    <p>Каждый — маленькая история.</p>
                  </div>
                  <button
                    type="button"
                    className="sort-button"
                    onClick={() => setDescending(!descending)}
                  >
                    {descending ? "Сначала новые" : "Сначала старые"}{" "}
                    <ChevronDown size={14} />
                  </button>
                </div>
                <div className="filter-row">
                  <div className="segmented" aria-label="Фильтр календарей">
                    {[
                      { id: "all", label: "Все календари" },
                      { id: "active", label: "Активные" },
                      { id: "draft", label: "Черновики" },
                    ].map((f) => (
                      <button
                        type="button"
                        key={f.id}
                        className={filter === f.id ? "active" : ""}
                        onClick={() => setFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <label className="search-field">
                    <Search size={16} />
                    <input
                      placeholder="Найти календарь"
                      aria-label="Найти календарь"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                <div className="dashboard-grid">
                  <div className="calendar-cards">
                    {filtered.map((c) => (
                      <article
                        className={`calendar-card theme-${c.theme}`}
                        key={c.id}
                      >
                        <button
                          type="button"
                          className="card-cover"
                          onClick={() => setSelected(c)}
                          aria-label={`Открыть ${c.title}`}
                        >
                          <span className="card-status">
                            {c.isExample
                              ? "Пример календаря"
                              : c.status === "active"
                                ? "Активный"
                                : "Черновик"}
                            <span />
                          </span>
                          {c.photos[0] ? (
                            <img
                              src={c.photos[0]}
                              alt="Обложка вашего календаря"
                              className="cover-photo"
                            />
                          ) : (
                            <>
                              <span className="cover-flower flower-one">✳</span>
                              <span className="cover-flower flower-two">✳</span>
                              <div className="mini-envelope">
                                <i />
                                <span>
                                  для тебя <Heart size={16} />
                                </span>
                              </div>
                              <span className="cover-dot" />
                            </>
                          )}
                          <span className="cover-plan">
                            <CalendarDays size={13} /> {c.plan} дней
                          </span>
                        </button>
                        <div className="card-body">
                          <div className="card-recipient">
                            <span>
                              {c.relation === "мама"
                                ? "🌷"
                                : c.relation === "для себя"
                                  ? "🌱"
                                  : "🧡"}
                            </span>{" "}
                            ПОЛУЧАТЕЛЬ · {c.recipient.toLocaleUpperCase()}
                          </div>
                          <h3>
                            <button
                              type="button"
                              onClick={() => setSelected(c)}
                            >
                              {c.title}
                            </button>
                          </h3>
                          <span className="card-date">
                            {formatDate(c.startDate)} —{" "}
                            {formatDate(addDays(c.startDate, c.plan - 1))}
                          </span>
                          <div className="card-progress-line">
                            <span
                              style={{
                                width: `${(c.days.filter((d) => d.openedAt).length / c.plan) * 100}%`,
                              }}
                            />
                          </div>
                          <div className="card-footer">
                            <span>
                              {c.days.filter((d) => d.openedAt).length} из{" "}
                              {c.plan} сюрпризов открыто
                            </span>
                            <button
                              type="button"
                              className="round-arrow"
                              onClick={() => setSelected(c)}
                              aria-label={`Перейти в ${c.title}`}
                            >
                              <ArrowUpRight size={18} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                    <button
                      type="button"
                      className="new-calendar-card"
                      onClick={() => setWizard("new")}
                    >
                      <span className="new-plus">
                        <Plus size={27} />
                      </span>
                      <h3>
                        А кого порадуем <br />в следующий раз?
                      </h3>
                      <p>Впереди столько хороших поводов.</p>
                      <span className="new-card-cta">
                        Создать календарь <ArrowRight size={15} />
                      </span>
                      <span className="new-card-spark" aria-hidden="true">
                        ✧
                      </span>
                    </button>
                    {filtered.length === 0 && (
                      <p className="no-results">
                        {search
                          ? "Ничего не нашлось. Попробуйте другое имя."
                          : "Здесь пока пусто. Давайте создадим что-нибудь хорошее."}
                      </p>
                    )}
                  </div>
                  <aside className="inspiration-aside">
                    <span className="aside-icon">
                      <Lightbulb size={21} />
                    </span>
                    <h3>Повод найдётся.</h3>
                    <p>А мы поможем с идеей.</p>
                    {[
                      {
                        type: "birthday",
                        emoji: "🎂",
                        title: "До дня рождения",
                        text: "Ожидание — тоже праздник",
                        cls: "peach",
                      },
                      {
                        type: "self",
                        emoji: "🌿",
                        title: "Для себя, с любовью",
                        text: "7 дней заботы о себе",
                        cls: "mint",
                      },
                      {
                        type: "distance",
                        emoji: "💌",
                        title: "Ближе на расстоянии",
                        text: "Когда хочется быть рядом",
                        cls: "purple",
                      },
                    ].map((t) => (
                      <button
                        type="button"
                        key={t.type}
                        className="idea-row"
                        onClick={() => template(t.type)}
                      >
                        <span className={`idea-emoji ${t.cls}`}>{t.emoji}</span>
                        <span>
                          <b>{t.title}</b>
                          <small>{t.text}</small>
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    ))}
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => nav("inspiration")}
                    >
                      Больше вдохновения <ArrowUpRight size={14} />
                    </button>
                  </aside>
                </div>
              </section>
              <section className="mini-how">
                <div>
                  <span className="eyebrow">ВСЁ ПРОЩЕ, ЧЕМ КАЖЕТСЯ</span>
                  <h3>От идеи до «как же приятно!»</h3>
                </div>
                <div className="mini-how-step">
                  <span>01</span>
                  <p>
                    Выберите
                    <br />
                    <b>своего человека</b>
                  </p>
                </div>
                <span className="dashed-arrow" aria-hidden="true">
                  ↝
                </span>
                <div className="mini-how-step">
                  <span>02</span>
                  <p>
                    Добавьте
                    <br />
                    <b>личного волшебства</b>
                  </p>
                </div>
                <span className="dashed-arrow" aria-hidden="true">
                  ↝
                </span>
                <div className="mini-how-step">
                  <span>03</span>
                  <p>
                    Дарите радость
                    <br />
                    <b>день за днём</b>
                  </p>
                </div>
              </section>
            </>
          ) : view === "inspiration" ? (
            <>
              <div className="page-intro">
                <span className="section-kicker">СОБРАНО С ЛЮБОВЬЮ</span>
                <h1>
                  Для радости не нужен
                  <br />
                  <em>особенный повод.</em>
                </h1>
                <p>
                  Начните с идеи и сделайте её своей. Все задания можно
                  изменить.
                </p>
              </div>
              <div className="inspiration-grid">
                {[
                  {
                    type: "birthday",
                    emoji: "🎂",
                    title: "Ещё ближе к празднику",
                    text: "Тёплые воспоминания, смешные загадки и маленькие сюрпризы до дня рождения.",
                    color: "peach",
                  },
                  {
                    type: "self",
                    emoji: "🌱",
                    title: "Неделя нежности к себе",
                    text: "Выдохнуть. Замедлиться. Вспомнить, как приятно заботиться о самом важном человеке.",
                    color: "mint",
                  },
                  {
                    type: "distance",
                    emoji: "💌",
                    title: "Рядом, где бы вы ни были",
                    text: "Общий плейлист, виртуальное свидание и слова, которые согревают на расстоянии.",
                    color: "lavender",
                  },
                ].map((t) => (
                  <button
                    type="button"
                    key={t.type}
                    className={`template-card theme-${t.color}`}
                    onClick={() => template(t.type)}
                  >
                    <span className="template-emoji">{t.emoji}</span>
                    <span className="section-kicker">7 ДНЕЙ · БЕСПЛАТНО</span>
                    <h2>{t.title}</h2>
                    <p>{t.text}</p>
                    <span className="template-link">
                      Создать по этой идее <ArrowUpRight size={18} />
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : view === "pricing" ? (
            <>
              <div className="page-intro">
                <span className="section-kicker">
                  У КАЖДОЙ ИСТОРИИ СВОЙ РИТМ
                </span>
                <h1>
                  Неделя. Месяц.
                  <br />
                  <em>А может, целый год?</em>
                </h1>
                <p>
                  Одна оплата за один календарь. Никаких подписок и
                  автопродлений.
                </p>
              </div>
              <div className="pricing-grid">
                {PLANS.map((p) => (
                  <article
                    className={`pricing-card ${p.days === 30 ? "featured" : ""}`}
                    key={p.days}
                  >
                    <span className="plan-badge">{p.tag}</span>
                    <strong className="plan-number">
                      {p.days}
                      <span>дней</span>
                    </strong>
                    <h2>{p.title}</h2>
                    <p>{p.description}</p>
                    <div className="plan-price">
                      {p.price ? money(p.price) : "0 €"}
                      <small>
                        {p.price ? "за календарь" : "навсегда бесплатно"}
                      </small>
                    </div>
                    <ul>
                      <li>
                        <Check size={15} /> Задания, загадки и подарки
                      </li>
                      <li>
                        <Check size={15} /> Личные фото и истории
                      </li>
                      <li>
                        <Check size={15} /> 4 темы оформления
                      </li>
                      <li>
                        <Check size={15} /> {p.days} отдельных сюрпризов
                      </li>
                    </ul>
                    <button
                      type="button"
                      className={
                        p.days === 30 ? "primary-button" : "secondary-button"
                      }
                      onClick={() =>
                        setWizard({
                          id: newId(),
                          title: "",
                          recipient: "",
                          relation: "мама",
                          interests: ["Еда и кофе"],
                          plan: p.days,
                          startDate: localDate(
                            clock || new Date(),
                            "Europe/Madrid",
                          ),
                          timezone: "Europe/Madrid",
                          theme: "peach",
                          days: [],
                          photos: [],
                          story: "",
                          status: "draft",
                          createdAt: new Date().toISOString(),
                        })
                      }
                    >
                      Выбрать {p.days} дней <ArrowUpRight size={17} />
                    </button>
                  </article>
                ))}
              </div>
              <p className="pricing-footnote">
                <ShieldCheck size={16} /> Цены — настройки этого прототипа. В
                деморежиме деньги не списываются.
              </p>
            </>
          ) : (
            <>
              <div className="page-intro">
                <span className="section-kicker">
                  ЧУТЬ-ЧУТЬ ВАС — И МНОГО РАДОСТИ
                </span>
                <h1>
                  Подарок, который
                  <br />
                  <em>длится дольше.</em>
                </h1>
                <p>
                  Не обязательно ждать декабря. У вашего календаря может быть
                  любой повод.
                </p>
              </div>
              <div className="how-grid">
                {[
                  {
                    n: "01",
                    icon: Heart,
                    title: "Выберите своего человека",
                    text: "Мама, друг, любимый человек или вы сами. Расскажите, что ему нравится, — предложим подходящие идеи.",
                  },
                  {
                    n: "02",
                    icon: ImageIcon,
                    title: "Соберите личную историю",
                    text: "Добавьте совместные фото, напишите тёплые слова и отредактируйте сюрпризы на каждый день.",
                  },
                  {
                    n: "03",
                    icon: Gift,
                    title: "Дарите день за днём",
                    text: "Получатель открывает по одному новому окошку. Прошедшие дни остаются доступными, будущие ждут своей даты.",
                  },
                ].map((s) => (
                  <article className="how-card" key={s.n}>
                    <span className="how-number">{s.n}</span>
                    <s.icon size={29} />
                    <h2>{s.title}</h2>
                    <p>{s.text}</p>
                  </article>
                ))}
              </div>
              <div className="faq-block">
                <h2>Ещё немного полезного</h2>
                {[
                  {
                    q: "Можно начать не перед Новым годом?",
                    a: "Конечно. Выберите любую дату начала: день рождения, годовщину, отпуск или обычный понедельник.",
                  },
                  {
                    q: "Можно открыть будущие дни заранее?",
                    a: "В настоящем опубликованном календаре — нет: доступ проверяет сервер по часовому поясу получателя. Прошедшие окошки остаются доступными.",
                  },
                  {
                    q: "Где хранятся фотографии?",
                    a: "В этой демонстрации — в вашем браузере. После подключения Supabase они загружаются в закрытое хранилище с доступом только для владельца и получателя.",
                  },
                  {
                    q: "Напоминания уже работают?",
                    a: "В деморежиме письма не отправляются. Для запуска нужен Odoo и подтверждённое согласие получателя на ежедневные напоминания.",
                  },
                ].map((f) => (
                  <details key={f.q}>
                    <summary>
                      {f.q}
                      <Plus size={17} />
                    </summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
              <button
                type="button"
                className="primary-button"
                onClick={() => setWizard("new")}
              >
                Создать первый календарь <ArrowUpRight size={17} />
              </button>
            </>
          )}
          <footer className="page-footer">
            <span>
              даты. <i>Маленькие радости. Каждый день.</i>
            </span>
            <button type="button" onClick={() => setInfo("privacy")}>
              <ShieldCheck size={12} /> Ваши моменты в безопасности
            </button>
          </footer>
        </main>
      </div>
      {wizard && (
        <CalendarWizard
          initial={wizard === "new" ? undefined : wizard}
          onClose={() => setWizard(null)}
          onSave={saveCalendar}
        />
      )}
      {reward && selected && (
        <Modal
          label={`Сюрприз дня ${reward.number}`}
          onClose={() => setReward(null)}
        >
          <div className={`reward-card theme-${selected.theme}`}>
            <Confetti />
            <span className="reward-label">
              <Sparkles size={15} /> ДЕНЬ {reward.number} ·{" "}
              {
                {
                  task: "МАЛЕНЬКОЕ ЗАДАНИЕ",
                  riddle: "ЗАГАДКА",
                  gift: "ВАШ ПОДАРОК",
                  story: "ТЁПЛАЯ ИСТОРИЯ",
                }[reward.kind]
              }
            </span>
            {reward.photo ||
            selected.photos[
              (reward.number - 1) % Math.max(1, selected.photos.length)
            ] ? (
              <div className="reward-photo">
                <img
                  src={
                    reward.photo ||
                    selected.photos[
                      (reward.number - 1) % selected.photos.length
                    ]
                  }
                  alt="Личное воспоминание от создателя"
                />
              </div>
            ) : (
              <motion.div
                className="reward-emoji"
                initial={{ scale: 0.3, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 10 }}
              >
                {
                  { task: "☀️", riddle: "🧩", gift: "🎁", story: "💌" }[
                    reward.kind
                  ]
                }
              </motion.div>
            )}
            <h2>{reward.title}</h2>
            <p className="reward-text">{reward.text}</p>
            {reward.kind === "riddle" && reward.answer && (
              <button
                type="button"
                className="answer-button"
                onClick={() => setAnswer(!answer)}
              >
                {answer ? reward.answer : "Показать ответ ✧"}
              </button>
            )}
            {selected.story && (
              <div className="reward-personal">
                <Heart size={17} />
                <p>{selected.story}</p>
              </div>
            )}
            <button
              type="button"
              className="primary-button"
              onClick={() => setReward(null)}
            >
              Сохранить это чувство <Heart size={16} />
            </button>
            <span className="reward-signature">
              До следующего маленького чуда ✦
            </span>
          </div>
        </Modal>
      )}
      {info && (
        <Modal label="Информация" onClose={() => setInfo(null)}>
          <div className="info-modal">
            <span className="info-emoji">
              {info.includes("share")
                ? "💌"
                : info.includes("notif")
                  ? "🔔"
                  : "🧡"}
            </span>
            <h2>
              {info === "share-demo"
                ? "Сначала — маленький шаг"
                : info === "share"
                  ? "Ваш подарок ждёт"
                  : info === "notifications"
                    ? "Ни одного пропущенного чуда"
                    : info === "recipient-notify"
                      ? "Письма с хорошим настроением"
                      : "Ваше личное пространство"}
            </h2>
            {info === "share-demo" ? (
              <>
                <p>
                  В этой версии календари сохраняются в вашем браузере. Общая
                  ссылка появится после подключения Supabase и входа в аккаунт.
                </p>
                <p>
                  Пока можно скачать календарь вместе с фотографиями и текстами.
                </p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={backup}
                >
                  <Download size={16} /> Скачать календарь
                </button>
              </>
            ) : info === "share" ? (
              <>
                <p>
                  Доступ к сюрпризам по этой ссылке. Передайте её только своему
                  получателю. Создание новой ссылки отключает предыдущую.
                </p>
                <div className="input-row">
                  <input
                    aria-label="Ссылка на календарь"
                    readOnly
                    value={shareLink}
                    className="text-input"
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Скопировать ссылку"
                    onClick={() =>
                      navigator.clipboard
                        .writeText(shareLink)
                        .then(() => notify("Ссылка скопирована"))
                        .catch(() =>
                          notify("Выделите и скопируйте ссылку вручную"),
                        )
                    }
                  >
                    <Copy size={19} />
                  </button>
                </div>
              </>
            ) : info === "recipient-notify" ? (
              <>
                <p>
                  Одно письмо в день, когда открывается новый сюрприз.
                  Подтвердите согласие; отказаться можно в любое время.
                </p>
                <label className="consent-check">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />{" "}
                  Я согласен получать ежедневные напоминания
                </label>
                <button
                  type="button"
                  className="primary-button"
                  disabled={!consent || !config.notificationsEnabled}
                  onClick={async () => {
                    try {
                      await request(`/api/r/${recipientToken}`, {
                        method: "PATCH",
                        body: JSON.stringify({ consent: true }),
                      });
                      notify("Напоминания включены");
                      setInfo(null);
                    } catch (e) {
                      notify(
                        e instanceof Error ? e.message : "Попробуйте позже",
                      );
                    }
                  }}
                >
                  Включить напоминания
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={async () => {
                    try {
                      await request(`/api/r/${recipientToken}`, {
                        method: "PATCH",
                        body: JSON.stringify({ consent: false }),
                      });
                      notify("Напоминания отключены");
                      setInfo(null);
                    } catch (e) {
                      notify(
                        e instanceof Error ? e.message : "Попробуйте позже",
                      );
                    }
                  }}
                >
                  Отключить напоминания
                </button>
                {!config.notificationsEnabled && (
                  <p className="field-hint">Рассылка ещё не подключена.</p>
                )}
              </>
            ) : info === "notifications" ? (
              <>
                <p>
                  Получателю можно отправлять ежедневное письмо о новом окошке.
                  Адрес и пожелание напоминать указываются в мастере, а
                  получатель подтверждает согласие сам.
                </p>
                <div className="soft-note">
                  <Mail size={20} />
                  <p>
                    {config.notificationsEnabled
                      ? "Рассылка подключена. Согласие можно дать внутри календаря."
                      : "В демонстрации письма не отправляются. Для запуска рассылки нужно подключить Odoo."}
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setInfo(null);
                    setWizard("new");
                  }}
                >
                  Создать календарь <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <>
                <p>
                  {accessToken
                    ? "Фотографии хранятся в закрытом хранилище. Получатель видит сюрпризы только после наступления их даты. Ссылка является ключом к календарю: делитесь ей лично."
                    : "В этой демонстрации календари и фотографии сохраняются только в браузере на этом устройстве. Режим не предназначен для хранения секретов: здесь можно попробовать мастер и анимации."}
                </p>
                <p>
                  Для обмена защищёнными календарями используются вход в
                  аккаунт, закрытое хранилище и серверная проверка дат.
                </p>
              </>
            )}
          </div>
        </Modal>
      )}
      {account && (
        <Modal label="Мой аккаунт" onClose={() => setAccount(false)}>
          <div className="info-modal">
            <span className="info-emoji">✨</span>
            <h2>
              {accessToken ? "Ваша мастерская" : "Сохраните свои истории"}
            </h2>
            {accessToken ? (
              <>
                <p>{userEmail}</p>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={async () => {
                    await supabase.current?.auth.signOut();
                    setAccount(false);
                    setCalendars([makeExample(new Date())]);
                    notify("Вы вышли из аккаунта");
                  }}
                >
                  <LogOut size={16} /> Выйти
                </button>
              </>
            ) : (
              <>
                <p>
                  {config.mode === "demo"
                    ? "Сейчас доступна локальная мастерская. Ваши календари сохраняются на этом устройстве. Подключение аккаунтов подготовлено для Supabase."
                    : "Войдите по ссылке из письма — без пароля. Календари будут доступны с любого устройства."}
                </p>
                {config.mode === "production" && (
                  <>
                    <label className="field-label" htmlFor="auth-email">
                      Ваш email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      className="text-input"
                      value={authEmail}
                      placeholder="you@example.com"
                      onChange={(e) => setAuthEmail(e.target.value)}
                    />
                    <button
                      type="button"
                      className="primary-button"
                      disabled={
                        authBusy ||
                        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail)
                      }
                      onClick={signIn}
                    >
                      <Mail size={16} />{" "}
                      {authBusy ? "Отправляем…" : "Получить ссылку для входа"}
                    </button>
                  </>
                )}
                <span className="mode-label">
                  <span />
                  {config.mode === "demo"
                    ? "Демонстрационная версия"
                    : "Вход через Supabase"}
                </span>
              </>
            )}
          </div>
        </Modal>
      )}
      {checkout && (
        <LiveCheckout
          calendar={checkout}
          config={config}
          request={request}
          notify={notify}
          onClose={() => setCheckout(null)}
          onPaid={() => {
            setCalendars((prev) =>
              prev.map((c) =>
                c.id === checkout.id ? { ...c, status: "active" } : c,
              ),
            );
            setSelected({ ...checkout, status: "active" });
            setCheckout(null);
            notify("Оплата подтверждена. Теперь можно опубликовать календарь.");
          }}
        />
      )}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 10, x: "-50%" }}
          >
            <span className="toast-icon">
              <Sparkles size={17} />
            </span>
            <p>{toast}</p>
            <button
              type="button"
              aria-label="Закрыть уведомление"
              onClick={() => setToast("")}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
function ImageIcon({ size = 24 }: { size?: number }) {
  return <BookOpen size={size} />;
}
