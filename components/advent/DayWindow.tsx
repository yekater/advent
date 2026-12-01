"use client";
import { motion, useReducedMotion } from "framer-motion";
import { LockKeyhole, Check, Sparkles, Gift, ArrowUpRight } from "lucide-react";
import { useState } from "react";
export type WindowProps = {
  number: number;
  date: string;
  unlocked: boolean;
  opened: boolean;
  today: boolean;
  kind: string;
  onOpen: () => Promise<void> | void;
  onLocked: () => void;
};
export default function DayWindow({
  number,
  date,
  unlocked,
  opened,
  today,
  onOpen,
  onLocked,
}: WindowProps) {
  const reduced = useReducedMotion();
  const [shaking, setShaking] = useState(false);
  const [opening, setOpening] = useState(false);
  async function handleClick() {
    if (!unlocked) {
      setShaking(true);
      onLocked();
      setTimeout(() => setShaking(false), 500);
      return;
    }
    if (opening) return;
    setOpening(true);
    try {
      if (!reduced) await new Promise((resolve) => setTimeout(resolve, 430));
      await onOpen();
    } finally {
      setOpening(false);
    }
  }
  return (
    <motion.button
      type="button"
      aria-label={`День ${number}, ${date}. ${opened ? "Уже открыт" : unlocked ? "Открыть сюрприз" : "Пока закрыт"}`}
      aria-disabled={!unlocked}
      onClick={handleClick}
      className={`day-window ${opened ? "is-opened" : unlocked ? "is-ready" : "is-locked"} ${today ? "is-today" : ""} day-pattern-${number % 4}`}
      whileHover={reduced ? {} : { y: -5, rotate: unlocked ? -1 : 0 }}
      whileTap={{ scale: 0.96 }}
      animate={shaking && !reduced ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
      style={{ perspective: 700 }}
    >
      <motion.div
        className="day-door"
        animate={
          opening && !reduced
            ? { rotateY: -100, opacity: 0 }
            : { rotateY: 0, opacity: 1 }
        }
        transition={{ duration: 0.45, ease: "easeInOut" }}
        style={{ transformOrigin: "left" }}
      >
        <span className="window-top">
          <span>{today ? "СЕГОДНЯ" : opened ? "ОТКРЫТО" : date}</span>
          {opened ? (
            <Check size={17} />
          ) : unlocked ? (
            <ArrowUpRight size={17} />
          ) : (
            <motion.span
              animate={!reduced && shaking ? { y: [0, -6, 0] } : { y: 0 }}
            >
              <LockKeyhole size={14} />
            </motion.span>
          )}
        </span>
        <span className="day-number">{String(number).padStart(2, "0")}</span>
        <span className="window-bottom">
          {opened ? (
            <>
              <Check size={13} /> Ваш момент
            </>
          ) : unlocked ? (
            <>
              <Sparkles size={13} /> {opening ? "Открываем…" : "Чудо внутри"}
            </>
          ) : (
            <>
              <Gift size={13} /> Скоро откроется
            </>
          )}
        </span>
        {number % 4 === 0 && <span className="window-doodle">✳</span>}
        {number % 4 === 2 && (
          <span className="window-doodle heart-doodle">♡</span>
        )}
      </motion.div>
    </motion.button>
  );
}
