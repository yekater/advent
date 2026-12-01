"use client";

import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; radius: number; speed: number; phase: number; opacity: number; vx: number; vy: number };

/** A decorative canvas, adapted from the snowfall example supplied with the request. */
export default function Snowfall({ reduced }: { reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const container = canvas?.parentElement;
    if (!canvas || !context || !container) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, previous = 0;
    let flakes: Flake[] = [];
    const pointer = { x: -1000, y: -1000, active: false };
    const random = (min: number, max: number) => min + Math.random() * (max - min);
    const still = () => reduced || media.matches;

    function paint() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#fffdf4";
      for (const flake of flakes) {
        context.globalAlpha = flake.opacity;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    }

    function resize() {
      if (!canvas || !context || !container) return;
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(150, Math.max(40, Math.round(width * height / 5500)));
      flakes = Array.from({ length: count }, () => ({
        x: random(0, width), y: random(0, height), radius: random(0.8, 2.8),
        speed: random(0.25, 0.8), phase: random(0, Math.PI * 2),
        opacity: random(0.35, 0.85), vx: 0, vy: 0,
      }));
      paint();
    }

    function loop(time: number) {
      const delta = previous ? Math.min((time - previous) / 16.67, 2) : 1;
      previous = time;
      for (const flake of flakes) {
        if (pointer.active) {
          const dx = flake.x - pointer.x, dy = flake.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < 110) {
            const force = (1 - distance / 110) * 0.22;
            flake.vx += dx / distance * force * delta;
            flake.vy += dy / distance * force * delta;
          }
        }
        flake.vx *= Math.pow(0.96, delta);
        flake.vy *= Math.pow(0.96, delta);
        flake.x += (Math.sin(time * 0.0007 + flake.phase) * 0.24 + flake.vx) * delta;
        flake.y += (flake.speed + flake.vy) * delta;
        if (flake.y > height + 4) { flake.y = -4; flake.x = random(0, width); }
        if (flake.y < -5) flake.y = height + 4;
        if (flake.x < -5) flake.x = width + 4;
        if (flake.x > width + 5) flake.x = -4;
      }
      paint();
      frame = requestAnimationFrame(loop);
    }

    function updateAnimation() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!still() && !document.hidden) frame = requestAnimationFrame(loop);
      else paint();
    }
    function move(event: PointerEvent) {
      if (!container || event.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height;
    }
    function leave() { pointer.active = false; }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    updateAnimation();
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", updateAnimation);
    media.addEventListener("change", updateAnimation);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", updateAnimation);
      media.removeEventListener("change", updateAnimation);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
