"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import Snowfall from "./Snowfall";

type Stage = "front" | "riddle" | "finished";
type DayData = { locked: true; year: number } | { locked: false; lines: string[]; hint?: string };
const staticCity = process.env.NEXT_PUBLIC_STATIC_CITY === "true";
const basePath = staticCity ? "/advent" : "";
const openDays: Record<1 | 2, DayData> = {
  1: { locked: false, lines: ["Si algo dulce y caliente quieres encontrar,", "una pequeña pista tendrás que buscar.", "Ve donde dejamos el ruido de la calle al entrar,", "y mira dentro de aquello que te ayuda a caminar."], hint: "Busca cerca de la entrada, donde descansan tus zapatos." },
  2: { locked: false, lines: ["Un gran arquitecto necesita descansar,", "antes de ponerse su sueño a diseñar.", "Ve al rincón más blando donde sueles dormir,", "con la tele de fondo queriendo seguir."] },
};

export default function WinterCity() {
  const [day, setDay] = useState<1 | 2 | null>(null);
  const [stage, setStage] = useState<Stage>("front");
  const [hint, setHint] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [dayData, setDayData] = useState<DayData | null>(null);
  const [dayError, setDayError] = useState(false);
  const requestId = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (!video.current) return;
      if (reduced || media.matches || document.hidden) video.current.pause();
      else void video.current.play().catch(() => {});
    };
    update();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => { media.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, [reduced]);

  async function loadDay(value: 1 | 2) {
    const id = ++requestId.current;
    setDayData(null);
    setDayError(false);
    if (staticCity) { setDayData(openDays[value]); return; }
    try {
      const response = await fetch(`/api/adventure/days/${value}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: DayData = await response.json();
      if (id === requestId.current) setDayData(data);
    } catch { if (id === requestId.current) setDayError(true); }
  }
  function openDay(value: 1 | 2) {
    setDay(value);
    setStage("front");
    setHint(false);
    dialog.current?.showModal();
    void loadDay(value);
  }
  function closeDay() { dialog.current?.close(); }

  return <main className={`adventure ${reduced ? "reduce-motion" : ""}`} lang="es" style={{ "--poster-image": `url('${basePath}/winter-poster.jpg')`, "--postcard-image": `url('${basePath}/postcard-art.svg')` } as CSSProperties}>
    <div className="scene-background" aria-hidden="true">
      <video ref={video} className="scene-video" autoPlay muted loop playsInline poster={`${basePath}/winter-poster.jpg`}>
        <source src={`${basePath}/winter-city.mp4`} type="video/mp4" />
      </video>
      <div className="scene-wash" />
      <Snowfall reduced={reduced} />
    </div>

    <header className="scene-header">
      <Link href="/" className="scene-brand" aria-label="Adviento, inicio"><span>✳</span> adviento<sup>®</sup></Link>
      <div className="header-note">Una pequeña historia<br />para nosotros</div>
      <button className="scene-disc" onClick={() => setReduced(!reduced)} aria-pressed={reduced} aria-label={reduced ? "Activar movimiento" : "Reducir movimiento"} title={reduced ? "Activar movimiento" : "Reducir movimiento"}>{reduced ? "▶" : "Ⅱ"}</button>
    </header>

    <div className="scene-title"><p>UN DICIEMBRE PARA NOSOTROS</p><h1>La magia está <em>en los pequeños detalles.</em></h1><span>Dos días, dos pequeñas historias por descubrir.</span></div>

    <div className="character-hotspots" aria-label="Personajes de la ciudad">
      <button className="character-marker marker-one" onClick={() => openDay(1)} aria-label="Abrir la historia del 1 de diciembre"><span className="marker-number">01</span><span className="marker-label">Una misión especial <b>↗</b></span></button>
      <button className="character-marker marker-two" onClick={() => openDay(2)} aria-label="Abrir la historia del 2 de diciembre"><span className="marker-number">02</span><span className="marker-label">Una nueva sorpresa <b>↗</b></span></button>
    </div>

    <footer className="scene-footer"><span>DESLIZA LA MIRADA. ENCUENTRA UNA HISTORIA.</span><div className="date-navigation" aria-label="Elige una fecha"><button onClick={() => openDay(1)}><small>01</small> Diciembre <span>↗</span></button><button onClick={() => openDay(2)}><small>02</small> Diciembre <span>↗</span></button></div><span className="footer-right">HECHO CON CARIÑO ✳</span></footer>

    <dialog ref={dialog} className="quest-dialog" onClose={() => setDay(null)} aria-labelledby="quest-title" onClick={(event) => { if (event.target === dialog.current) closeDay(); }}>
      <div className="quest-stage">
        <div className="quest-top"><span>ADVIENTO <i>✳</i> {day === 1 ? "01" : "02"} / 02</span><button className="quest-close" onClick={closeDay} aria-label="Cerrar y volver a la ciudad">×</button></div>
        {!dayData ? <div className="preparing" role="status"><h2 id="quest-title">{dayError ? "No hemos podido abrir esta ventana." : "Buscando tu historia…"}</h2>{dayError && <><p>Comprueba tu conexión e inténtalo de nuevo.</p><button className="paper-button" onClick={() => day && void loadDay(day)}>Volver a intentar</button></>}</div> : dayData.locked ? <div className="preparing"><span className="postmark-icon">✳</span><p className="quest-eyebrow">{day} DE DICIEMBRE</p><h2 id="quest-title">Una historia <em>por llegar.</em></h2><p>Esta ventana se abrirá el {day} de diciembre de {dayData.year}. Te esperará sin prisa.</p><button className="paper-button" onClick={closeDay}>Volver a la ciudad <span>↗</span></button></div> : day === 2 ? <div className="gaudi-card"><div className="gaudi-card-top"><span>CUADERNO DE UN ARQUITECTO</span><span>N.º 02 / DICIEMBRE</span></div><div className="gaudi-ornament" aria-hidden="true">⌂ <span>✳</span></div><p className="quest-eyebrow">UNA PISTA DE GAUDÍ</p><h2 id="quest-title">Todo gran sueño<br /><em>empieza en casa.</em></h2><div className="gaudi-rule"/><p className="gaudi-riddle">{dayData.lines.map((line) => <span key={line}>{line}</span>)}</p><p className="gaudi-signature">Con ingenio y cariño, Gaudí</p><button className="paper-button dark" onClick={closeDay}>Comenzar la búsqueda <span>↗</span></button></div> : <>
          <div className="quest-heading"><p className="quest-eyebrow">UNA POSTAL PARA TI · 1 DE DICIEMBRE</p><h2 id="quest-title">{stage === "finished" ? <>La aventura <em>continúa.</em></> : <>Tienes una misión especial <em>esta noche...</em></>}</h2><p>{stage === "front" ? "Una pequeña pista, un poquito de magia y algo bonito por descubrir." : stage === "riddle" ? "Cada buena historia empieza con una pista." : "El siguiente capítulo te espera fuera de la pantalla."}</p></div>
          {stage === "finished" ? <div className="finished-card" role="status"><div className="celebration" aria-hidden="true">✦ <span>✧</span> ✦</div><span className="finished-icon">✳</span><h3>¡Perfecto!</h3><p>Ahora deja el ordenador y sigue las instrucciones del papel...</p><button className="paper-button dark" onClick={closeDay}>Volver a la ciudad <span>↗</span></button></div> : <>
            <div className={`postcard-perspective ${stage === "riddle" ? "is-flipped" : ""}`}>
              <div className="postcard-inner">
                <div className="postcard-face postcard-front" aria-hidden={stage !== "front"}>
                  {/* Replace /postcard-art.svg with your own postcard artwork in public/assets. */}
                  <div className="postcard-art"><div className="postcard-front-copy"><span>UNA CARTA PARA TI</span><strong>Un pequeño<br /><em>secreto</em></strong><span>✳ &nbsp; CON TODO MI CARIÑO &nbsp; ✳</span></div></div>
                  <div className="postcard-caption"><span>UNA POSTAL DE INVIERNO</span><span>01 / 02</span></div>
                </div>
                <div className="postcard-face postcard-back" aria-hidden={stage !== "riddle"}>
                  <div className="postcard-back-top"><span>CARTE POSTALE</span><span>✳ &nbsp; ADVIENTO</span></div>
                  <div className="postcard-back-content"><div className="riddle"><span>PARA TI, CON CARIÑO</span><p>{dayData.lines.map((line) => <span className="poem-line" key={line}>{line}</span>)}</p><em>Con amor ♡</em></div><div className="postcard-address"><div className="stamp">✳<small>UN INVIERNO<br />CONTIGO</small></div><div className="postal-lines"><i/><i/><i/></div><span>PARA MI PERSONA<br />FAVORITA</span></div></div>
                </div>
              </div>
            </div>
            <div className="quest-actions">{stage === "front" ? <button className="paper-button dark" onClick={() => setStage("riddle")}>Abrir la postal <span>↗</span></button> : <><button className="hint-button" onClick={() => setHint(!hint)} aria-expanded={hint}>¿Necesitas una pequeña pista? <span>{hint ? "−" : "+"}</span></button>{hint && <p className="hint-text" role="status">{dayData.hint}</p>}<button className="paper-button dark" onClick={() => setStage("finished")}>¡Ya tengo la nota! <span>↗</span></button></>}</div>
          </>}
        </>}
        <div className="quest-bottom">UNA PEQUEÑA HISTORIA PARA NOSOTROS <span>✳</span> HECHO CON CARIÑO</div>
      </div>
    </dialog>
  </main>;
}
