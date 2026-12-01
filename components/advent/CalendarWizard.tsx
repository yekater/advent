"use client";
import { useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  UploadCloud,
  Trash2,
  ShieldCheck,
  Sparkles,
  Gift,
  Heart,
  Palette,
  Camera,
  PartyPopper,
} from "lucide-react";
import {
  Calendar,
  DayContent,
  Plan,
  Theme,
  RECIPIENTS,
  INTERESTS,
  newId,
  PLANS,
  THEMES,
  generateDays,
  localDate,
  addDays,
  formatDate,
  money,
} from "@/lib/calendar";
import Modal from "./Modal";
const steps = [
  { name: "Кому дарим", icon: Heart },
  { name: "Что любит", icon: Sparkles },
  { name: "Формат и стиль", icon: Palette },
  { name: "Ваши моменты", icon: Camera },
  { name: "Всё готово", icon: PartyPopper },
];
export default function CalendarWizard({
  initial,
  onClose,
  onSave,
}: {
  initial?: Calendar;
  onClose: () => void;
  onSave: (calendar: Calendar) => Promise<void>;
}) {
  const [step, setStep] = useState(0),
    [relation, setRelation] = useState(initial?.relation || "мама"),
    [name, setName] = useState(initial?.recipient || ""),
    [interests, setInterests] = useState(initial?.interests || ["Еда и кофе"]),
    [custom, setCustom] = useState(""),
    [plan, setPlan] = useState<Plan>(initial?.plan || 7),
    [startDate, setStartDate] = useState(
      initial?.startDate || localDate(new Date(), "Europe/Madrid"),
    ),
    [timezone, setTimezone] = useState(initial?.timezone || "Europe/Madrid"),
    [theme, setTheme] = useState<Theme>(initial?.theme || "peach"),
    [photos, setPhotos] = useState<string[]>(initial?.photos || []),
    [story, setStory] = useState(initial?.story || ""),
    [title, setTitle] = useState(initial?.title || ""),
    [days, setDays] = useState<DayContent[]>(initial?.days || []),
    [currentDay, setCurrentDay] = useState(0),
    [email, setEmail] = useState(initial?.email || ""),
    [notifications, setNotifications] = useState(
      initial?.notifications || false,
    ),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [method, setMethod] = useState("paypal");
  const generatedFor = useRef(
    initial?.days.length
      ? JSON.stringify([initial.plan, initial.interests, initial.recipient])
      : "",
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  function next() {
    setError("");
    if (step === 0 && !name.trim()) {
      setError("Как зовут получателя?");
      return;
    }
    if (step === 1 && interests.length === 0) {
      setError("Выберите хотя бы один интерес.");
      return;
    }
    if (step === 2) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
        startDate < localDate(new Date(), timezone)
      ) {
        setError("Выберите сегодняшнюю или будущую дату.");
        return;
      }
      const key = JSON.stringify([plan, interests, name]);
      if (days.length !== plan || generatedFor.current !== key) {
        setDays(generateDays(plan, interests, name));
        generatedFor.current = key;
      }
    }
    if (step === 3 && !title.trim()) setTitle(`Маленькие радости · ${name}`);
    setStep(Math.min(4, step + 1));
    scrollRef.current?.scrollTo({ top: 0 });
  }
  async function upload(files: FileList | null) {
    if (!files) return;
    setError("");
    const nextPhotos = [...photos];
    for (const f of Array.from(files).slice(0, 7 - photos.length)) {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 8 * 1024 * 1024
      ) {
        setError("Подойдут JPG, PNG или WebP до 8 МБ.");
        continue;
      }
      try {
        const bitmap = await createImageBitmap(f);
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas
          .getContext("2d")!
          .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        nextPhotos.push(canvas.toDataURL("image/jpeg", 0.78));
      } catch {
        setError("Не удалось открыть изображение. Попробуйте другой файл.");
      }
    }
    setPhotos(nextPhotos);
  }
  function updateDay(patch: Partial<DayContent>) {
    setDays((prev) =>
      prev.map((d, i) => (i === currentDay ? { ...d, ...patch } : d)),
    );
  }
  async function save() {
    setError("");
    const incomplete = days.find((d) => !d.title.trim() || !d.text.trim());
    if (incomplete) {
      setError(`Заполните название и текст дня ${incomplete.number}.`);
      return;
    }
    if (notifications && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Укажите email для напоминаний.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        id: initial && !initial.isExample ? initial.id : newId(),
        title: title.trim() || `Маленькие радости · ${name}`,
        recipient: name.trim(),
        relation,
        interests,
        plan,
        startDate,
        timezone,
        theme,
        days: days.length === plan ? days : generateDays(plan, interests, name),
        photos,
        story,
        status: plan === 7 ? "active" : "draft",
        createdAt: initial?.createdAt || new Date().toISOString(),
        email,
        notifications,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Не удалось сохранить. Попробуйте ещё раз.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal onClose={onClose} label="Создать календарь" wide>
      <div className="wizard">
        <aside className="wizard-aside">
          <span className="eyebrow">НЕМНОГО ВАШЕГО ВОЛШЕБСТВА</span>
          <h2>
            Большой подарок
            <br />
            из маленьких
            <br />
            <em>моментов.</em>
          </h2>
          <div className="wizard-steps">
            {steps.map((s, i) => (
              <div
                key={s.name}
                className={`wizard-step ${i === step ? "current" : ""} ${i < step ? "done" : ""}`}
              >
                <span>
                  {i < step ? <Check size={15} /> : <s.icon size={16} />}
                </span>
                <div>
                  <small>ШАГ {i + 1}</small>
                  <b>{s.name}</b>
                </div>
              </div>
            ))}
          </div>
          <div className="wizard-note">
            <ShieldCheck size={18} />
            <p>
              Ваши воспоминания —<br />
              только для вас и получателя.
            </p>
          </div>
        </aside>
        <section className="wizard-main">
          <div className="mobile-step">
            ШАГ {step + 1} ИЗ 5 <span>{steps[step].name}</span>
          </div>
          <div className="wizard-body" ref={scrollRef}>
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.2 }}
              >
                {step === 0 && (
                  <>
                    <span className="section-kicker">
                      С НАЧАЛА САМОЕ ВАЖНОЕ
                    </span>
                    <h2>Кого будем радовать?</h2>
                    <p className="muted">
                      Выберите своего человека. А может, это вы?
                    </p>
                    <div className="recipient-grid">
                      {RECIPIENTS.map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          className={`recipient-choice ${relation === r.key ? "selected" : ""}`}
                          onClick={() => {
                            setRelation(r.key);
                            if (r.key === "для себя") setName("Меня");
                          }}
                        >
                          <span className="recipient-emoji">{r.emoji}</span>
                          <b>{r.label}</b>
                          {relation === r.key && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                    <label className="field-label" htmlFor="recipient-name">
                      Как зовут получателя?
                    </label>
                    <input
                      autoComplete="given-name"
                      id="recipient-name"
                      placeholder="Например, Анна"
                      maxLength={60}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="text-input"
                    />
                    <p className="field-hint">
                      Это имя появится в личном календаре.
                    </p>
                  </>
                )}
                {step === 1 && (
                  <>
                    <span className="section-kicker">
                      ТО, ЧТО ЗАЖИГАЕТ ГЛАЗА
                    </span>
                    <h2>Что любит {name}?</h2>
                    <p className="muted">
                      Подберём идеи заданий по интересам. Можно несколько.
                    </p>
                    <div className="interest-grid">
                      {INTERESTS.map((interest, i) => (
                        <button
                          key={interest}
                          type="button"
                          className={`interest-chip ${interests.includes(interest) ? "selected" : ""}`}
                          onClick={() =>
                            setInterests((prev) =>
                              prev.includes(interest)
                                ? prev.filter((x) => x !== interest)
                                : [...prev, interest],
                            )
                          }
                        >
                          <span>
                            {
                              [
                                "🧳",
                                "🎬",
                                "📚",
                                "🎧",
                                "☕",
                                "🎨",
                                "🎾",
                                "🎲",
                                "🌿",
                                "🕯️",
                              ][i]
                            }
                          </span>
                          {interest}
                          {interests.includes(interest) && <Check size={15} />}
                        </button>
                      ))}
                    </div>
                    <label className="field-label" htmlFor="custom-interest">
                      А может, что-то особенное?
                    </label>
                    <div className="input-row">
                      <input
                        id="custom-interest"
                        className="text-input"
                        maxLength={50}
                        placeholder="Астрономия, котики, Гарри Поттер…"
                        value={custom}
                        onChange={(e) => setCustom(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (custom.trim()) {
                              setInterests([
                                ...new Set([...interests, custom.trim()]),
                              ]);
                              setCustom("");
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Добавить интерес"
                        className="icon-button add-interest"
                        onClick={() => {
                          if (custom.trim()) {
                            setInterests([
                              ...new Set([...interests, custom.trim()]),
                            ]);
                            setCustom("");
                          }
                        }}
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                    <div className="custom-chips">
                      {interests
                        .filter((i) => !INTERESTS.includes(i))
                        .map((i) => (
                          <button
                            type="button"
                            key={i}
                            onClick={() =>
                              setInterests(interests.filter((x) => x !== i))
                            }
                          >
                            {i} ×
                          </button>
                        ))}
                    </div>
                    <div className="soft-note">
                      <Sparkles size={19} />
                      <p>
                        Внутри будут задания, загадки и поводы побыть вместе. На
                        следующем шаге их можно изменить.
                      </p>
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <span className="section-kicker">
                      ПУСТЬ ОЖИДАНИЕ БУДЕТ ПРЕКРАСНЫМ
                    </span>
                    <h2>Сколько дней волшебства?</h2>
                    <p className="muted">
                      Одна оплата за календарь. Без подписки.
                    </p>
                    <div className="plan-choices">
                      {PLANS.map((p) => (
                        <button
                          type="button"
                          key={p.days}
                          onClick={() => {
                            setPlan(p.days);
                            setCurrentDay(0);
                          }}
                          className={`plan-choice ${plan === p.days ? "selected" : ""}`}
                        >
                          <span className="radio-dot" />
                          <div>
                            <strong>
                              {p.days} <small>дней</small>
                            </strong>
                            <span>{p.title}</span>
                          </div>
                          <b>{p.price === 0 ? "Бесплатно" : money(p.price)}</b>
                        </button>
                      ))}
                    </div>
                    <div className="field-grid">
                      <div>
                        <label className="field-label" htmlFor="start-date">
                          Первый день
                        </label>
                        <input
                          id="start-date"
                          className="text-input"
                          type="date"
                          min={localDate(new Date(), timezone)}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="timezone">
                          Часовой пояс получателя
                        </label>
                        <select
                          id="timezone"
                          className="text-input"
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                        >
                          {[
                            "Europe/Madrid",
                            "Europe/Moscow",
                            "Europe/Berlin",
                            "Europe/London",
                            "Asia/Almaty",
                            "Asia/Yekaterinburg",
                            "Asia/Tbilisi",
                            "America/Lima",
                            "America/New_York",
                            "Asia/Dubai",
                          ].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className="field-label">
                      И настроение календаря
                    </label>
                    <div className="theme-choices">
                      {THEMES.map((t) => (
                        <button
                          type="button"
                          key={t.key}
                          className={`theme-choice ${theme === t.key ? "selected" : ""}`}
                          onClick={() => setTheme(t.key)}
                          aria-label={t.name}
                          title={t.name}
                        >
                          <span style={{ background: t.color }}>
                            {theme === t.key && <Check size={20} />}
                          </span>
                          <small>{t.name.split(" ")[0]}</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 3 && (
                  <>
                    <span className="section-kicker">
                      ЗДЕСЬ НАЧИНАЕТСЯ ЛИЧНОЕ
                    </span>
                    <h2>Добавьте частичку себя</h2>
                    <p className="muted">
                      Фотографии и слова, которые значат больше любого подарка.
                    </p>
                    <label className="field-label" htmlFor="calendar-title">
                      Название календаря
                    </label>
                    <input
                      id="calendar-title"
                      className="text-input"
                      maxLength={100}
                      placeholder={`Маленькие радости · ${name}`}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                    <input
                      ref={fileRef}
                      type="file"
                      className="sr-only"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => upload(e.target.files)}
                    />
                    <button
                      type="button"
                      className="upload-zone"
                      onClick={() => fileRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        upload(e.dataTransfer.files);
                      }}
                      disabled={photos.length >= 7}
                    >
                      <UploadCloud size={27} />
                      <b>
                        {photos.length >= 7
                          ? "Все 7 фото добавлены"
                          : "Ваши любимые фотографии"}
                      </b>
                      <span>
                        Нажмите или перетащите · до 7 фото · JPG, PNG, WebP
                      </span>
                    </button>
                    {photos.length > 0 && (
                      <div className="photo-strip">
                        {photos.map((src, i) => (
                          <div key={i}>
                            <img src={src} alt={`Ваше фото ${i + 1}`} />
                            <button
                              aria-label={`Удалить фото ${i + 1}`}
                              type="button"
                              onClick={() =>
                                setPhotos(photos.filter((_, j) => j !== i))
                              }
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="field-label" htmlFor="story">
                      Личное послание
                    </label>
                    <textarea
                      id="story"
                      className="text-input"
                      rows={3}
                      maxLength={2000}
                      placeholder="Помнишь тот день? Я хочу, чтобы каждый новый день дарил тебе улыбку…"
                      value={story}
                      onChange={(e) => setStory(e.target.value)}
                    />
                    <div className="day-editor">
                      <div className="editor-header">
                        <b>
                          <Gift size={16} /> Что прячется внутри
                        </b>
                        <select
                          aria-label="Выбрать день для редактирования"
                          value={currentDay}
                          onChange={(e) =>
                            setCurrentDay(Number(e.target.value))
                          }
                        >
                          {days.map((d, i) => (
                            <option key={d.number} value={i}>
                              День {d.number}
                            </option>
                          ))}
                        </select>
                      </div>
                      {days[currentDay] && (
                        <>
                          <div className="field-grid">
                            <input
                              className="text-input"
                              aria-label="Название сюрприза"
                              maxLength={120}
                              value={days[currentDay].title}
                              onChange={(e) =>
                                updateDay({ title: e.target.value })
                              }
                            />
                            <select
                              className="text-input"
                              aria-label="Тип сюрприза"
                              value={days[currentDay].kind}
                              onChange={(e) =>
                                updateDay({
                                  kind: e.target.value as DayContent["kind"],
                                })
                              }
                            >
                              <option value="task">Задание</option>
                              <option value="riddle">Загадка</option>
                              <option value="gift">Подарок</option>
                              <option value="story">История</option>
                            </select>
                          </div>
                          <textarea
                            className="text-input"
                            aria-label="Содержание сюрприза"
                            rows={3}
                            maxLength={4000}
                            value={days[currentDay].text}
                            onChange={(e) =>
                              updateDay({ text: e.target.value })
                            }
                          />
                          {days[currentDay].kind === "riddle" && (
                            <input
                              className="text-input"
                              aria-label="Ответ на загадку"
                              placeholder="Ответ на загадку"
                              maxLength={500}
                              value={days[currentDay].answer || ""}
                              onChange={(e) =>
                                updateDay({ answer: e.target.value })
                              }
                            />
                          )}
                        </>
                      )}
                    </div>
                  </>
                )}
                {step === 4 && (
                  <>
                    <span className="section-kicker">
                      ОСТАЛОСЬ СОВСЕМ ЧУТЬ-ЧУТЬ
                    </span>
                    <h2>Ваше маленькое чудо готово</h2>
                    <p className="muted">
                      Проверьте детали, прежде чем сохранить календарь.
                    </p>
                    <div className={`review-card theme-${theme}`}>
                      <div className="review-icon">🎁</div>
                      <div>
                        <b>{title || `Маленькие радости · ${name}`}</b>
                        <span>
                          {formatDate(startDate)} —{" "}
                          {formatDate(addDays(startDate, plan - 1))}
                        </span>
                        <small>
                          {plan} дней · {photos.length} фото · Получатель:{" "}
                          {name}
                        </small>
                      </div>
                    </div>
                    <label className="field-label" htmlFor="recipient-email">
                      Email получателя{" "}
                      <span className="optional">необязательно</span>
                    </label>
                    <input
                      id="recipient-email"
                      type="email"
                      className="text-input"
                      placeholder="hello@example.com"
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <label className="toggle-row">
                      <input
                        type="checkbox"
                        checked={notifications}
                        onChange={(e) => setNotifications(e.target.checked)}
                      />
                      <span>
                        <b>Напоминать о маленьких радостях</b>
                        <small>
                          Ежедневное письмо после согласия получателя
                        </small>
                      </span>
                      <span className="toggle-ui" />
                    </label>
                    {plan !== 7 && (
                      <div className="checkout-block">
                        <div className="payment-methods">
                          <button
                            type="button"
                            className={method === "paypal" ? "selected" : ""}
                            onClick={() => setMethod("paypal")}
                          >
                            <b className="paypal-word">PayPal</b>
                          </button>
                          <button
                            type="button"
                            className={method === "payoneer" ? "selected" : ""}
                            onClick={() => setMethod("payoneer")}
                          >
                            <b>
                              payoneer<span className="payoneer-dot">●</span>
                            </b>
                          </button>
                        </div>
                        <p className="field-hint">
                          Календарь сохранится как черновик. Оплата и публикация
                          доступны после подключения{" "}
                          {method === "paypal" ? "PayPal" : "Payoneer Checkout"}
                          .
                        </p>
                      </div>
                    )}
                    <div className="review-total">
                      <span>Итого за {plan} дней</span>
                      <strong>
                        {plan === 7
                          ? "Бесплатно"
                          : money(PLANS.find((p) => p.days === plan)!.price)}
                      </strong>
                    </div>
                    <div className="soft-note">
                      <ShieldCheck size={20} />
                      <p>
                        {plan === 7
                          ? "7 дней — ваш подарок. Можно начать сразу."
                          : "Одноразовая покупка. Черновик можно редактировать до оплаты."}
                      </p>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <footer className="wizard-footer">
            {step > 0 ? (
              <button
                type="button"
                className="back-button"
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                  scrollRef.current?.scrollTo({ top: 0 });
                }}
              >
                <ArrowLeft size={17} /> Назад
              </button>
            ) : (
              <span className="muted">Займёт около 3 минут</span>
            )}
            {step < 4 ? (
              <button type="button" className="primary-button" onClick={next}>
                Продолжить <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="primary-button"
                disabled={saving}
                onClick={save}
              >
                {saving
                  ? "Сохраняем…"
                  : plan === 7
                    ? "Создать календарь"
                    : "Сохранить черновик"}{" "}
                <Check size={17} />
              </button>
            )}
          </footer>
        </section>
      </div>
    </Modal>
  );
}
