import catImg from "@/assets/cat.png";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { layoutOf, type GiftConfig, type LayoutItem } from "@/lib/gift-config";
import { parseNotes } from "@/lib/game-rules";

/* ---------- Sound (opt-in, never autoplay) ---------- */
let ctx: AudioContext | null = null;
let muted = true;
export const setMuted = (m: boolean) => (muted = m);
export function sfx(kind: "good" | "bad" | "click" | "win" | "power") {
  if (muted || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = { good: 660, bad: 160, click: 440, win: 880, power: 990 }[kind];
    o.type = kind === "bad" ? "sawtooth" : "triangle";
    o.frequency.setValueAtTime(f, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(kind === "bad" ? 90 : f * 1.5, ctx.currentTime + 0.15);
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.22);
  } catch {
    /* ignore */
  }
}

export function SoundToggle({ defaultOn }: { defaultOn: boolean }) {
  const [on, setOn] = useState(defaultOn);
  useEffect(() => {
    const s = localStorage.getItem("bday-sound");
    if (s) setOn(s === "1");
  }, []);
  useEffect(() => {
    setMuted(!on);
  }, [on]);
  return (
    <button
      aria-label={on ? "Mute sound" : "Unmute sound"}
      className="fixed right-3 top-3 z-[55] grid h-11 w-11 place-items-center rounded-full border-[3px] border-ink bg-paper text-xl shadow-[2px_3px_0_0_var(--ink)] active:translate-y-0.5"
      onClick={() => {
        const n = !on;
        setOn(n);
        localStorage.setItem("bday-sound", n ? "1" : "0");
        setMuted(!n);
        if (n) sfx("click");
      }}
    >
      {on ? "🔊" : "🔇"}
    </button>
  );
}

/* ---------- Typing effect ---------- */
export function useTyped(text: string, speed: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (speed <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(text.length);
      return;
    }
    const t = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(t), x) : x + 1)), speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

/* ---------- Movable elements (editor arrange mode) ---------- */
type EditCtx = {
  selected: string | null;
  select: (id: string) => void;
  commit: (id: string, patch: Partial<LayoutItem>) => void;
  snap: boolean;
};
export const EditContext = createContext<EditCtx | null>(null);

export function Movable({ id, c, children, className = "" }: { id: string; c: GiftConfig; children: ReactNode; className?: string }) {
  const edit = useContext(EditContext);
  const base = layoutOf(c, id);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ px: number; py: number; x: number; y: number; w: number } | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const x = drag?.x ?? base.x;
  const y = drag?.y ?? base.y;
  const sel = edit?.selected === id;
  const style = {
    transform: `translate(${x}cqw, ${y}cqw) rotate(${base.rot}deg) scale(${base.scale})`,
    zIndex: base.z ? 10 + base.z : undefined,
    ["--anim-local" as string]: base.speed,
  };
  if (!edit) return <div className={`relative ${className}`} style={style}>{children}</div>;

  const snapV = (v: number) => (edit.snap ? Math.round(v / 5) * 5 : Math.round(v * 10) / 10);
  return (
    <div
      ref={el}
      className={`relative cursor-move touch-none ${className} ${sel ? "outline-dashed outline-[3px] outline-offset-4 outline-pop" : "hover:outline-dashed hover:outline-2 hover:outline-pop/50"}`}
      style={style}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        edit.select(id);
        if (base.locked) return;
        const w = el.current?.closest("[data-stage-root]")?.getBoundingClientRect().width ?? 360;
        start.current = { px: e.clientX, py: e.clientY, x: base.x, y: base.y, w };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        setDrag({ x: snapV(s.x + ((e.clientX - s.px) / s.w) * 100), y: snapV(s.y + ((e.clientY - s.py) / s.w) * 100) });
      }}
      onPointerUp={() => {
        if (start.current && drag) edit.commit(id, { x: drag.x, y: drag.y });
        start.current = null;
        setDrag(null);
      }}
    >
      {children}
      {sel && (
        <>
          {["-left-2 -top-2", "-right-2 -top-2", "-left-2 -bottom-2", "-right-2 -bottom-2"].map((p) => (
            <span key={p} className={`pointer-events-none absolute h-3 w-3 rounded-sm border-2 border-paper bg-pop ${p}`} />
          ))}
          {base.locked && <span className="absolute -top-6 left-0 rounded bg-ink px-1 text-xs text-paper">🔒</span>}
        </>
      )}
      {drag && Math.abs(drag.x) < 0.5 && <span className="pointer-events-none absolute -bottom-[200vh] -top-[200vh] left-1/2 w-px bg-pop" />}
    </div>
  );
}

export const CAT_IMG = catImg;
export const isPhoto = (s: string) => /^(https?:\/\/|\/|data:image)/.test(String(s ?? ""));

/** Renders the cat emoji as the creator's real cat photo, photo links as images; any other emoji stays text. */
export function Glyph({ e, className = "" }: { e: string; className?: string }) {
  if (e === "🐱") return <img src={catImg} alt="Billi" draggable={false} className={`inline-block h-[1.15em] w-auto select-none align-middle drop-shadow-md ${className}`} />;
  if (isPhoto(e)) return <img src={e} alt="" draggable={false} className={`h-full w-full select-none rounded-lg object-cover ${className}`} />;
  return <>{e}</>;
}

/** Plays a simple melody. Only ever called from a tap, so it ignores the mute (the tap is the opt-in). */
let tuneStop: (() => void) | null = null;
export function playNotes(notes: string, beatMs = 320): number {
  if (typeof window === "undefined") return 0;
  tuneStop?.();
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const ac = ctx;
    let t = ac.currentTime + 0.05;
    const oscs: OscillatorNode[] = [];
    for (const [f, beats] of parseNotes(notes)) {
      const dur = (beats * beatMs) / 1000;
      if (f > 0) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + dur);
        oscs.push(o);
      }
      t += dur;
    }
    tuneStop = () => oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
    return (t - ac.currentTime) * 1000;
  } catch {
    return 0;
  }
}
export const stopNotes = () => tuneStop?.();
export const BIRTHDAY_SONG =
  "G4:0.75 G4:0.25 A4 G4 C5 B4:2 G4:0.75 G4:0.25 A4 G4 D5 C5:2 G4:0.75 G4:0.25 G5 E5 C5 B4 A4:2 F5:0.75 F5:0.25 E5 C5 D5 C5:2";
