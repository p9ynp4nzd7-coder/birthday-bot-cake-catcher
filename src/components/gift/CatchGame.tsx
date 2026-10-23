import { useCallback, useEffect, useRef, useState } from "react";
import { fill, pick, type GiftConfig } from "@/lib/gift-config";
import { Movable, sfx } from "./fx";

type Kind = "good" | "bad" | "shield" | "slow" | "magnet" | "coin";
type Item = { id: number; x: number; y: number; emoji: string; kind: Kind; v: number };
type Pop = { id: number; x: number; y: number; text: string; bad?: boolean };

const PRESETS = {
  easy: { spawn: 55, speed: 0.6, lives: 5 },
  normal: { spawn: 40, speed: 0.85, lives: 3 },
  hard: { spawn: 28, speed: 1.2, lives: 2 },
};
const POWER: Record<string, { kind: Kind; emoji: string }> = {
  shield: { kind: "shield", emoji: "🛡️" },
  slow: { kind: "slow", emoji: "🐢" },
  magnet: { kind: "magnet", emoji: "🧲" },
  coin: { kind: "coin", emoji: "🪙" },
};
const splitEmoji = (s: string) => Array.from(new Intl.Segmenter().segment(s)).map((x) => x.segment).filter((x) => x.trim());
const POWER_MS = 5000;

export function CatchGame({ c, onDone }: { c: GiftConfig; onDone: () => void }) {
  const g = c.game;
  const p = g.difficulty === "custom" ? { spawn: Math.max(8, g.spawnEvery), speed: Math.max(0.1, g.fallSpeed), lives: Math.max(1, g.lives) } : PRESETS[g.difficulty];
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [paused, setPaused] = useState(false);
  const [, force] = useState(0);
  const [shake, setShake] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const s = useRef({ items: [] as Item[], pops: [] as Pop[], plate: 50, score: 0, lives: p.lives, combo: 0, best: 0, elapsed: 0, id: 0, spawn: 0, shield: 0, slow: 0, magnet: 0, keys: { l: false, r: false } });

  const good = splitEmoji(g.goodItems);
  const bad = splitEmoji(g.badItems);
  const goodLines = g.goodReaction.split("|").filter(Boolean);
  const badLines = g.badReaction.split("|").filter(Boolean);

  const reset = useCallback(() => {
    s.current = { ...s.current, items: [], pops: [], plate: 50, score: 0, lives: p.lives, combo: 0, best: 0, elapsed: 0, spawn: 0, shield: 0, slow: 0, magnet: 0 };
  }, [p.lives]);

  // single game loop: only runs while playing & not paused
  useEffect(() => {
    if (phase !== "play" || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const st = s.current;
      const ms = Math.min(50, now - last);
      last = now;
      st.elapsed += ms;
      const dt = ms / 16.67;
      const ramp = 1 + (g.rampPer10s / 100) * (st.elapsed / 10000);
      const slowF = st.slow > st.elapsed ? 0.45 : 1;
      if (st.keys.l) st.plate = Math.max(8, st.plate - 1.6 * dt);
      if (st.keys.r) st.plate = Math.min(92, st.plate + 1.6 * dt);

      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = (p.spawn * (0.75 + Math.random() * 0.5)) / ramp;
        const r = Math.random();
        let kind: Kind = bad.length && r < 0.28 ? "bad" : "good";
        let emoji = (kind === "bad" ? pick(bad) : pick(good)) ?? "🎂";
        if (g.powerups && r > 0.93) {
          const pw = pick(Object.values(POWER))!;
          kind = pw.kind;
          emoji = pw.emoji;
        }
        st.items.push({ id: st.id++, x: 8 + Math.random() * 84, y: -6, emoji, kind, v: (0.5 + Math.random() * 0.4) * p.speed });
      }

      const keep: Item[] = [];
      for (const it of st.items) {
        it.y += it.v * dt * ramp * slowF;
        if (st.magnet > st.elapsed && it.kind !== "bad" && it.y > 30) it.x += (st.plate - it.x) * 0.08 * dt;
        const hit = it.y > 78 && it.y < 90 && Math.abs(it.x - st.plate) < 12;
        if (hit) {
          catchItem(it);
          continue; // removed immediately -> can never score twice
        }
        if (it.y < 105) keep.push(it);
        else if (it.kind === "good") st.combo = 0;
      }
      st.items = keep;
      force((n) => n + 1);
      const left = g.seconds * 1000 - st.elapsed;
      if (left <= 0 || st.lives <= 0 || st.score >= g.target) {
        setPhase("end");
        sfx(st.score >= g.target ? "win" : "bad");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const catchItem = (it: Item) => {
      const st = s.current;
      const pop = (text: string, b = false) => {
        const id = it.id;
        st.pops.push({ id, x: it.x, y: 74, text, bad: b });
        setTimeout(() => (st.pops = st.pops.filter((q) => q.id !== id)), 900);
      };
      if (it.kind === "bad") {
        if (st.shield > st.elapsed) {
          pop("🛡️ Shield ne bacha liya!");
          return;
        }
        st.lives -= 1;
        st.score = Math.max(0, st.score - g.penaltyBad);
        st.combo = 0;
        pop(pick(badLines) ?? "Oops", true);
        setShake((x) => x + 1);
        sfx("bad");
        navigator.vibrate?.(60);
        return;
      }
      if (it.kind === "shield" || it.kind === "slow" || it.kind === "magnet") {
        st[it.kind] = st.elapsed + POWER_MS;
        pop({ shield: "🛡️ Shield ON!", slow: "🐢 Slow-mo!", magnet: "🧲 Magnet!" }[it.kind]);
        sfx("power");
        return;
      }
      st.combo += 1;
      st.best = Math.max(st.best, st.combo);
      const mult = 1 + Math.floor(st.combo / Math.max(1, g.comboEvery));
      const pts = (it.kind === "coin" ? 3 : g.pointsGood) * mult;
      st.score += pts;
      pop(`+${pts} ${mult > 1 ? `x${mult} ` : ""}${pick(goodLines) ?? ""}`);
      sfx("good");
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused]);

  // keyboard
  useEffect(() => {
    if (phase !== "play") return;
    const set = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") s.current.keys.l = v;
      else if (k === "arrowright" || k === "d") s.current.keys.r = v;
      else if (v && (k === "p" || k === " ")) setPaused((x) => !x);
      else return;
      e.preventDefault();
    };
    const dn = (e: KeyboardEvent) => set(e, true);
    const up = (e: KeyboardEvent) => set(e, false);
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
      s.current.keys = { l: false, r: false };
    };
  }, [phase]);

  const move = (clientX: number) => {
    const r = area.current?.getBoundingClientRect();
    if (!r || paused || phase !== "play") return;
    s.current.plate = Math.min(92, Math.max(8, ((clientX - r.left) / r.width) * 100));
  };
  const start = () => {
    reset();
    setPaused(false);
    setPhase("play");
    sfx("click");
  };

  const st = s.current;
  const won = st.score >= g.target;
  const timeLeft = Math.max(0, Math.ceil((g.seconds * 1000 - st.elapsed) / 1000));
  const active = (k: "shield" | "slow" | "magnet") => st[k] > st.elapsed;

  return (
    <div className="safe-screen flex flex-col bg-sun bg-dots pt-14 text-ink">
      <div className="flex items-start justify-between gap-2 pr-12">
        <Movable id="game.title" c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(g.title, c)}</h2></Movable>
      </div>

      {phase === "intro" && (
        <div className="flex flex-1 flex-col justify-center gap-5">
          <div className="sticker anim-pop bg-paper p-5 text-lg font-semibold leading-snug">{fill(g.howTo, c)}</div>
          <div className="anim-float text-center text-7xl">🍽️</div>
          <p className="text-center font-bold">Target: {g.target} points · {g.seconds}s · {"❤️".repeat(Math.min(p.lives, 6))} lives</p>
          <button className="btn-goofy bg-pop text-xl text-paper" onClick={start}>{fill(g.startButton, c)}</button>
          <button className="btn-goofy bg-paper text-base" onClick={onDone}>{fill(g.skipButton, c)}</button>
        </div>
      )}

      {phase !== "intro" && (
        <>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center text-sm font-bold">
            <span className="sticker bg-paper px-1 py-1">⭐ {st.score}</span>
            <span className="sticker bg-paper px-1 py-1">⏱ {timeLeft}s</span>
            <span className="sticker bg-paper px-1 py-1">{"💛".repeat(Math.max(0, st.lives)) || "💀"}</span>
            <span className={`sticker px-1 py-1 ${st.combo >= g.comboEvery ? "bg-accent-fun text-paper" : "bg-paper"}`}>🔥 {st.combo}</span>
          </div>
          <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-paper">
            <div className="h-full bg-pop transition-all" style={{ width: `${Math.min(100, (st.score / g.target) * 100)}%` }} />
          </div>
          <div className="mt-2 flex gap-2">
            <button className="btn-mini" disabled={phase !== "play"} onClick={() => setPaused((x) => !x)}>{paused ? "▶ Resume" : "⏸ Pause"}</button>
            <button className="btn-mini" onClick={start}>🔁 Restart</button>
            <button className="btn-mini ml-auto" onClick={onDone}>⏭ Skip</button>
          </div>
          <div className="mt-1 flex h-6 gap-2 text-sm font-bold">
            {active("shield") && <span>🛡️ Shield</span>}
            {active("slow") && <span>🐢 Slow-mo</span>}
            {active("magnet") && <span>🧲 Magnet</span>}
          </div>
          <div
            ref={area}
            key={shake}
            className={`sticker relative flex-1 touch-none select-none overflow-hidden bg-paper ${shake ? "anim-shake" : ""}`}
            style={{ minHeight: 360 }}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              move(e.clientX);
            }}
            onPointerMove={(e) => move(e.clientX)}
          >
            {st.items.map((it) => (
              <span key={it.id} className={`pointer-events-none absolute -translate-x-1/2 text-4xl ${it.kind === "bad" ? "drop-shadow-[0_0_6px_rgba(255,0,0,.7)]" : it.kind === "good" ? "" : "anim-blink"}`} style={{ left: `${it.x}%`, top: `${it.y}%` }}>
                {it.emoji}
              </span>
            ))}
            {st.pops.map((q) => (
              <span key={"p" + q.id} className={`anim-float-up pointer-events-none absolute max-w-[70%] -translate-x-1/2 rounded-full px-2 py-0.5 text-center text-xs font-bold text-paper ${q.bad ? "bg-destructive" : "bg-ink"}`} style={{ left: `${Math.min(70, Math.max(30, q.x))}%`, top: `${q.y - 10}%` }}>
                {q.text}
              </span>
            ))}
            <span className={`pointer-events-none absolute -translate-x-1/2 text-6xl ${active("shield") ? "drop-shadow-[0_0_10px_var(--accent-fun)]" : ""}`} style={{ left: `${st.plate}%`, top: "80%" }}>🍽️</span>

            {paused && phase === "play" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper/90">
                <p className="font-display text-3xl font-black">⏸ Paused</p>
                <button className="btn-goofy bg-pop text-paper" onClick={() => setPaused(false)}>▶ Resume</button>
              </div>
            )}
            {phase === "end" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper/95 p-6 text-center">
                <div className="anim-pop text-7xl">{won ? "🏆" : "🫠"}</div>
                <p className="font-display text-2xl font-black">{fill(won ? g.winTitle : g.loseTitle, c)}</p>
                <p className="font-bold">Score: {st.score} · Best combo: {st.best}</p>
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={onDone}>{fill(g.nextButton, c)}</button>
                <button className="btn-goofy w-full bg-paper text-lg" onClick={start}>{fill(g.retryButton, c)}</button>
              </div>
            )}
          </div>
          {phase === "play" && <p className="mt-2 text-center text-sm font-semibold">👆 Ungli se plate ghumao · ⌨️ ← → / A D</p>}
        </>
      )}
    </div>
  );
}
