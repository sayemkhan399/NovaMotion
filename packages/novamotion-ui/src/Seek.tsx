"use client";

import React, { useEffect, useRef, useState } from "react";

export type SeekProps = {
  give?: number;
  spring?: number;
  width?: number;
  corner?: number;
  placeholder?: string;
  onSearch?: (query: string) => void;
  className?: string;
};

const SHUT = 48;
const LENS = 20;
const INSET = (SHUT - LENS) / 2;
const CORNER = 24;
const WIDE = 240;
const SNUG = 220;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

function springOf(tune: number) {
  return {
    k: 0.08 + (tune / 100) * 0.16,
    d: 0.62 + (tune / 100) * 0.2,
  };
}

function useSpring(target: number, tune = 50, instant = false) {
  const [at, setAt] = useState(target);
  const current = useRef(target);
  const velocity = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (instant) {
      current.current = target;
      velocity.current = 0;
      setAt(target);
      return;
    }

    const { k, d } = springOf(tune);
    let previous = 0;
    const tick = (time: number) => {
      const dt = previous ? clamp((time - previous) / 16.67, 0, 2.5) : 1;
      previous = time;
      velocity.current += (target - current.current) * k * dt;
      velocity.current *= Math.pow(d, dt);
      current.current += velocity.current * dt;

      if (
        Math.abs(target - current.current) < 0.02 &&
        Math.abs(velocity.current) < 0.02
      ) {
        current.current = target;
        velocity.current = 0;
        setAt(target);
        raf.current = 0;
        return;
      }

      setAt(current.current);
      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [target, tune, instant]);

  return at;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

export function Seek({
  give = 50,
  spring = 20,
  width,
  corner = CORNER,
  placeholder = "Search",
  onSearch,
  className = "",
}: SeekProps) {
  const [snug, setSnug] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 760px)").matches,
  );
  const [touch, setTouch] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches,
  );

  useEffect(() => {
    const room = window.matchMedia("(max-width: 760px)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const read = () => {
      setSnug(room.matches);
      setTouch(coarse.matches);
    };
    room.addEventListener("change", read);
    coarse.addEventListener("change", read);
    return () => {
      room.removeEventListener("change", read);
      coarse.removeEventListener("change", read);
    };
  }, []);

  const span = width ?? (snug ? SNUG : WIDE);
  const frame = useRef<HTMLDivElement | null>(null);
  const field = useRef<HTMLInputElement | null>(null);
  const beat = useRef(0);
  const rest = useRef(0);
  const [open, setOpen] = useState(false);
  const [press, setPress] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [lean, setLean] = useState({ x: 0, y: 0 });
  const still = prefersReducedMotion();

  useEffect(
    () => () => {
      window.clearTimeout(beat.current);
      window.clearTimeout(rest.current);
    },
    [],
  );

  const target = open ? Math.max(SHUT, span) : SHUT;
  const w = useSpring(
    target,
    clamp(spring, 0, 100),
    still,
  );
  const p = clamp(
    (w - SHUT) / Math.max(1, Math.max(SHUT, span) - SHUT),
    0,
    1,
  );

  useEffect(() => {
    const el = frame.current;
    if (!el || open || still) return;
    let raf = 0;
    let at = { x: 0, y: 0 };
    const publish = () => {
      raf = 0;
      setLean(at);
    };
    const read = (event: PointerEvent) => {
      const bounds = el.getBoundingClientRect();
      const scale =
        bounds.width / (el.offsetWidth || bounds.width) || 1;
      const dx =
        (event.clientX - (bounds.left + bounds.width / 2)) / scale;
      const dy =
        (event.clientY - (bounds.top + bounds.height / 2)) / scale;
      const distance = Math.hypot(dx, dy);
      const radius = 110;

      if (distance > radius) {
        if (at.x || at.y) {
          at = { x: 0, y: 0 };
          if (!raf) raf = requestAnimationFrame(publish);
        }
        return;
      }

      const pull =
        (1 - distance / radius) ** 1.4 * (2 + (give / 100) * 5);
      at = {
        x: (dx / (distance || 1)) * pull,
        y: (dy / (distance || 1)) * pull,
      };
      if (!raf) raf = requestAnimationFrame(publish);
    };
    const gone = () => {
      at = { x: 0, y: 0 };
      if (!raf) raf = requestAnimationFrame(publish);
    };

    document.addEventListener("pointermove", read, { passive: true });
    document.addEventListener("pointerleave", gone);
    return () => {
      document.removeEventListener("pointermove", read);
      document.removeEventListener("pointerleave", gone);
      cancelAnimationFrame(raf);
    };
  }, [open, give, still]);

  const start = () => {
    if (open) return;
    setPress(true);
    window.clearTimeout(beat.current);
    beat.current = window.setTimeout(
      () => {
        setPress(false);
        setOpen(true);
        field.current?.focus();
      },
      still ? 0 : 90,
    );
  };

  const away = () => {
    if (value.trim()) return;
    setOpen(false);
  };

  const tapped = () => {
    setBusy(true);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setBusy(false), 340);
  };

  return (
    <div
      className={`novamotion-seek ${className}`}
      ref={frame}
      data-open={open}
      data-press={press}
      data-busy={busy}
      data-flat={still || undefined}
      style={
        {
          "--seek-radius": `${clamp(corner, 0, CORNER)}px`,
          "--seek-width": `${w.toFixed(2)}px`,
          "--seek-progress": p.toFixed(3),
          "--seek-say": clamp((p - 0.55) / 0.45, 0, 1).toFixed(3),
          "--seek-x": `${lean.x.toFixed(2)}px`,
          "--seek-y": `${lean.y.toFixed(2)}px`,
          "--seek-inset": `${INSET}px`,
          "--seek-lens": `${LENS}px`,
          "--seek-shut": `${SHUT}px`,
          "--seek-frame": `${Math.max(SHUT, span) + 26}px`,
          "--seek-frame-height": `${SHUT + 40}px`,
        } as React.CSSProperties
      }
    >
      <style>{`
        .novamotion-seek {
          position: relative;
          width: var(--seek-frame);
          height: var(--seek-frame-height);
          display: grid;
          place-items: center;
          font-family: inherit;
        }
        .novamotion-seek-skin {
          position: absolute;
          left: 50%;
          top: 50%;
          width: var(--seek-width);
          height: var(--seek-shut);
          transform: translate(-50%, -50%) translate(var(--seek-x), var(--seek-y));
          border: 1px solid rgba(24,24,27,.12);
          border-radius: var(--seek-radius);
          background: #fff;
          box-shadow: 0 8px 24px rgba(24,24,27,.10), 0 1px 2px rgba(24,24,27,.04);
          transition: transform 140ms ease, box-shadow 180ms ease;
        }
        .novamotion-seek[data-open="true"] .novamotion-seek-skin {
          box-shadow: 0 12px 32px rgba(24,24,27,.12), 0 1px 2px rgba(24,24,27,.04);
        }
        .novamotion-seek[data-press="true"] .novamotion-seek-skin {
          transform: translate(-50%, -50%) translate(var(--seek-x), var(--seek-y)) scale(.94);
        }
        .novamotion-seek-lens {
          position: absolute;
          left: var(--seek-inset);
          top: var(--seek-inset);
          width: var(--seek-lens);
          height: var(--seek-lens);
          fill: none;
          stroke: #18181B;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
          pointer-events: none;
          z-index: 2;
          transition: stroke-width 120ms ease;
        }
        .novamotion-seek[data-busy="true"] .novamotion-seek-lens {
          stroke-width: 2.25;
        }
        .novamotion-seek-field {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          border: 0;
          outline: none;
          background: transparent;
          color: #18181B;
          font: 500 14px/1 inherit;
          padding: 0 calc(var(--seek-inset) + 4px) 0 44px;
          opacity: var(--seek-say);
          pointer-events: none;
          caret-color: #18181B;
        }
        .novamotion-seek[data-open="true"] .novamotion-seek-field {
          pointer-events: auto;
        }
        .novamotion-seek-field::placeholder {
          color: #A1A1AA;
        }
        .novamotion-seek-hit {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          border: 0;
          border-radius: var(--seek-radius);
          background: transparent;
          cursor: pointer;
        }
        .novamotion-seek[data-flat="true"] .novamotion-seek-skin,
        .novamotion-seek[data-flat="true"][data-press="true"] .novamotion-seek-skin {
          transition: none;
        }
      `}</style>
      <div className="novamotion-seek-skin">
        <svg
          className="novamotion-seek-lens"
          viewBox="0 0 18 18"
          aria-hidden="true"
        >
          <circle cx="7.6" cy="7.6" r="5.4" />
          <path d="M11.6 11.6 L15.4 15.4" />
        </svg>
        <input
          ref={field}
          className="novamotion-seek-field"
          type="text"
          value={value}
          placeholder={placeholder}
          aria-label={placeholder}
          inputMode={touch ? "none" : undefined}
          tabIndex={open ? 0 : -1}
          onChange={(event) => {
            setValue(event.target.value);
            tapped();
          }}
          onBlur={away}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setValue("");
              setOpen(false);
              field.current?.blur();
            } else if (event.key === "Enter") {
              event.preventDefault();
              onSearch?.(value.trim());
            }
          }}
        />
        {!open && (
          <button
            className="novamotion-seek-hit"
            aria-label={placeholder}
            onClick={start}
          />
        )}
      </div>
    </div>
  );
}
