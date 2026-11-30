'use client';

import { useEffect, useRef, useState } from 'react';
import { GradientAvatar } from '@outpacelabs/avatars';
import { DotsThree, Microphone, MicrophoneSlash } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

function hsl(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => {
    const k = (n + ((h % 360) + 360) / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * value).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function family(hue) {
  return [hsl(hue, 88, 64), hsl(hue + 34, 84, 58), hsl(hue - 20, 90, 68)];
}

const ROOM = [
  { name: 'Ines', hue: 342 },
  { name: 'Tom', hue: 198 },
];
const YOU = { name: 'You', hue: 22 };
const ME = ROOM.length;
const WAVE_BARS = [0, 1, 2, 3];

export function Huddle({ className = '' } = {}) {
  const [joined, setJoined] = useState(false);
  const [talking, setTalking] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const mutedRef = useRef(muted);
  const people = joined ? [...ROOM, YOU] : ROOM;
  const activeSpeaker = muted && talking === ME ? 0 : talking;

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    if (!joined) return undefined;

    const id = window.setInterval(() => {
      setTalking((current) => {
        let next = (current + 1 + Math.floor(Math.random() * 2)) % (ME + 1);
        if (mutedRef.current && next === ME) next = 0;
        return next;
      });
    }, 1700);

    return () => window.clearInterval(id);
  }, [joined]);

  const toggleRoom = () => {
    if (joined) {
      setJoined(false);
      setTalking(-1);
      setMuted(false);
      setOptionsOpen(false);
      return;
    }

    setTalking(0);
    setJoined(true);
  };

  return (
    <section
      aria-label="Huddle voice room"
      className={`w-full max-w-[300px] rounded-[24px] border border-[#E4E4E7] bg-white p-4 text-[#18181B] shadow-[0_12px_36px_rgba(24,24,27,0.08)] ${className}`}
      data-live={joined || undefined}
    >
      <header className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Huddle</h2>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            {joined ? 'You’re in the room' : '2 people in the room'}
          </p>
        </div>
        <span
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ${
            joined ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F4F4F5] text-[#71717A]'
          }`}
        >
          <span className={`size-1.5 rounded-full ${joined ? 'bg-[#16A34A]' : 'bg-[#A1A1AA]'}`} />
          {joined ? 'LIVE' : 'VOICE ROOM'}
        </span>
      </header>

      <div className="flex min-h-[94px] items-start justify-center gap-3">
        <AnimatePresence initial={false} mode="popLayout">
          {people.map((person, index) => {
            const isYou = person === YOU;
            const isTalking = joined && activeSpeaker === index;

            return (
              <motion.div
                key={person.name}
                layout
                layoutDependency={joined}
                className="flex w-[68px] flex-col items-center gap-1.5"
                data-talking={isTalking || undefined}
                data-muted={(isYou && muted) || undefined}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.16 } }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              >
                <span
                  className={`relative grid size-[58px] place-items-center overflow-hidden rounded-full border-2 transition-colors ${
                    isTalking ? 'border-[#16A34A]' : 'border-transparent'
                  }`}
                >
                  <GradientAvatar
                    seed={person.name}
                    size={54}
                    radius={0}
                    colors={family(person.hue)}
                  />
                  {isTalking && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center gap-[3px] rounded-full bg-[#18181B]/35"
                    >
                      {WAVE_BARS.map((bar) => (
                        <motion.span
                          key={bar}
                          className="h-3 w-[2px] origin-center rounded-full bg-white"
                          animate={{ scaleY: [0.35, 1, 0.5, 0.8] }}
                          transition={{
                            duration: 0.7,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: bar * 0.08,
                          }}
                        />
                      ))}
                    </span>
                  )}
                  {isYou && muted && (
                    <span className="absolute bottom-0 right-0 grid size-5 place-items-center rounded-full border-2 border-white bg-[#52525B] text-white">
                      <MicrophoneSlash size={10} weight="fill" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate text-[11px] font-medium text-[#52525B]">
                  {person.name}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex min-h-10 items-center justify-center gap-2">
        {joined && (
          <>
            <button
              type="button"
              aria-pressed={muted}
              aria-label={muted ? 'Unmute' : 'Mute'}
              onClick={() => setMuted((value) => !value)}
              className={`grid size-10 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A] ${
                muted
                  ? 'bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]'
                  : 'bg-[#F4F4F5] text-[#3F3F46] hover:bg-[#E4E4E7]'
              }`}
            >
              {muted ? (
                <MicrophoneSlash size={18} weight="fill" aria-hidden="true" />
              ) : (
                <Microphone size={18} weight="fill" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label="More options"
              aria-expanded={optionsOpen}
              aria-controls="huddle-room-options"
              onClick={() => setOptionsOpen((open) => !open)}
              className="grid size-10 place-items-center rounded-full bg-[#F4F4F5] text-[#3F3F46] transition-colors hover:bg-[#E4E4E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
            >
              <DotsThree size={20} weight="bold" aria-hidden="true" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={toggleRoom}
          className={`h-10 rounded-full px-5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A] ${
            joined
              ? 'bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]'
              : 'bg-[#15803D] text-white hover:bg-[#166534]'
          }`}
        >
          {joined ? 'Leave' : 'Join huddle'}
        </button>
      </div>
      <div
        id="huddle-room-options"
        role="status"
        hidden={!joined || !optionsOpen}
        className="mt-3 rounded-xl bg-[#F4F4F5] px-3 py-2 text-center text-[11px] text-[#52525B]"
      >
        3 people in this voice room
      </div>
    </section>
  );
}
