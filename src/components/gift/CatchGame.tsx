import { useEffect, useRef, useState } from "react";
import type { GiftConfig } from "@/lib/gift-config";

type Item = { id: number; x: number; y: number; emoji: string; good: boolean; v: number };
type Pop = { id: number; x: number; y: number; text: string };

const SPEED = { aasaan: 0.75, normal: 1, tough: 1.4 };
const splitEmoji = (s: string) => Array.from(new Intl.Segmenter().segment(s)).map((x) => x.segment).filter((x) => x.trim());

export function CatchGame({ c, onDone }: { c: GiftConfig; onDone: () => void }) {
  const g = c.game;
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(g.seconds);
  const [, force] = useState(0);
  const [shake, setShake] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const items = useRef<Item[]>([]);
  const pops = useRef<Pop[]>([]);
  const plateX = useRef(50);
  const scoreRef = useRef(0);
  const idRef = useRef(0);

  const good = splitEmoji(g.goodItems);
  const bad = splitEmoji(g.badItems);
  const goodLines = g.goodReaction.split("|");
  const badLines = g.badReaction.split("|");

  useEffect(() => {
    if (phase !== "play") return;
    let raf = 0;
    let last = performance.now();
    let spawn = 0;
    const start = last;
    const mult = SPEED[g.speed] ?? 1;
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      spawn -= dt;
      if (spawn <= 0) {
        spawn = (38 + Math.random() * 25) / mult;
        const isGood = bad.length === 0 || Math.random() > 0.27;
        const pool = isGood ? good : bad;
        items.current.push({
          id: idRef.current++,
          x: 8 + Math.random() * 84,
          y: -6,
          emoji: pool[Math.floor(Math.random() * pool.length)] ?? "🎂",
          good: isGood,
          v: (0.55 + Math.random() * 0.4) * mult,
        });
      }
      const keep: Item[] = [];
      for (const it of items.current) {
        it.y += it.v * dt;
        if (it.y > 80 && it.y < 90 && Math.abs(it.x - plateX.current) < 13) {
          if (it.good) {
            scoreRef.current += 1;
            pops.current.push({ id: it.id, x: it.x, y: 76, text: goodLines[Math.floor(Math.random() * goodLines.length)] ?? "" });
          } else {
            scoreRef.current = Math.max(0, scoreRef.current - 1);
            pops.current.push({ id: it.id, x: it.x, y: 76, text: badLines[Math.floor(Math.random() * badLines.length)] ?? "" });
            setShake((s) => s + 1);
          }
          setScore(scoreRef.current);
          setTimeout(() => (pops.current = pops.current.filter((p) => p.id !== it.id)), 800);
          continue;
        }
        if (it.y < 105) keep.push(it);
      }
      items.current = keep;
      const left = Math.max(0, g.seconds - Math.floor((now - start) / 1000));
      setTime(left);
      force((n) => n + 1);
      if (left <= 0 || scoreRef.current >= g.target) {
        setPhase("end");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const move = (clientX: number) => {
    const r = area.current?.getBoundingClientRect();
    if (!r) return;
    plateX.current = Math.min(92, Math.max(8, ((clientX - r.left) / r.width) * 100));
  };

  const start = () => {
    items.current = [];
    pops.current = [];
    scoreRef.current = 0;
    setScore(0);
    setTime(g.seconds);
    setPhase("play");
  };

  const won = score >= g.target;

  return (
    <div className="safe-screen flex flex-col bg-sun bg-dots text-ink">
      <h2 className="font-display text-3xl font-black leading-tight">{g.title}</h2>

      {phase === "intro" && (
        <div className="flex flex-1 flex-col justify-center gap-6">
          <div className="sticker anim-pop bg-paper p-5 text-lg font-semibold leading-snug">{g.howTo}</div>
          <div className="anim-float text-center text-7xl">🍽️</div>
          <p className="text-center font-bold">Target: {g.target} cheezein · {g.seconds} second</p>
          <button className="btn-goofy bg-pop text-xl text-paper" onClick={start}>{g.startButton}</button>
        </div>
      )}

      {phase !== "intro" && (
        <>
          <div className="mt-3 flex items-center justify-between gap-3 font-bold">
            <span className="sticker bg-paper px-3 py-1">⭐ {score}/{g.target}</span>
            <div className="h-4 flex-1 overflow-hidden rounded-full border-[3px] border-ink bg-paper">
              <div className="h-full bg-pop transition-all" style={{ width: `${Math.min(100, (score / g.target) * 100)}%` }} />
            </div>
            <span className="sticker bg-paper px-3 py-1">⏱ {time}s</span>
          </div>
          <div
            ref={area}
            key={shake}
            className={`sticker relative mt-4 flex-1 touch-none select-none overflow-hidden bg-paper ${shake ? "anim-shake" : ""}`}
            style={{ minHeight: 380 }}
            onPointerDown={(e) => move(e.clientX)}
            onPointerMove={(e) => move(e.clientX)}
            onTouchMove={(e) => e.touches[0] && move(e.touches[0].clientX)}
          >
            {items.current.map((it) => (
              <span key={it.id} className="pointer-events-none absolute -translate-x-1/2 text-4xl" style={{ left: `${it.x}%`, top: `${it.y}%` }}>
                {it.emoji}
              </span>
            ))}
            {pops.current.map((p) => (
              <span key={"p" + p.id} className="anim-float-up pointer-events-none absolute -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-sm font-bold text-paper" style={{ left: `${p.x}%`, top: `${p.y - 8}%` }}>
                {p.text}
              </span>
            ))}
            <span className="pointer-events-none absolute -translate-x-1/2 text-6xl" style={{ left: `${plateX.current}%`, top: "82%" }}>🍽️</span>

            {phase === "end" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper/90 p-6 text-center">
                <div className="anim-pop text-7xl">{won ? "🏆" : "🫠"}</div>
                <p className="font-display text-2xl font-black">{won ? g.winTitle : g.loseTitle}</p>
                <p className="font-bold">Score: {score}</p>
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={onDone}>{g.nextButton}</button>
                <button className="btn-goofy w-full bg-paper text-lg" onClick={start}>{g.retryButton}</button>
              </div>
            )}
          </div>
          {phase === "play" && <p className="mt-2 text-center text-sm font-semibold">👆 Ungli rakh ke left-right ghumao</p>}
        </>
      )}
    </div>
  );
}
