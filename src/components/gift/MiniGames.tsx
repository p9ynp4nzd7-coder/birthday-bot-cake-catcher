import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { fill, pick, type GiftConfig, type MiniGameText } from "@/lib/gift-config";
import { Glyph, Movable, isPhoto, sfx } from "./fx";

const splitEmoji = (s: string) => Array.from(new Intl.Segmenter().segment(s ?? "")).map((x) => x.segment).filter((x) => x.trim());
const lines = (s: string) => String(s ?? "").split("|").map((x) => x.trim()).filter(Boolean);
const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
};

/* ---------- shared look (same as the cake-catch game) ---------- */
type Pop = { id: number; x: number; y: number; text: string; bad?: boolean };
function usePops() {
  const [pops, setPops] = useState<Pop[]>([]);
  const id = useRef(0);
  const add = useCallback((text: string, x = 50, y = 40, bad = false) => {
    const p = { id: id.current++, x, y, text, bad };
    setPops((l) => [...l.slice(-5), p]);
    setTimeout(() => setPops((l) => l.filter((q) => q.id !== p.id)), 950);
  }, []);
  const clear = useCallback(() => setPops([]), []);
  return { pops, add, clear };
}
function Pops({ pops }: { pops: Pop[] }) {
  return (
    <>
      {pops.map((q) => (
        <span key={q.id} className={`anim-float-up pointer-events-none absolute z-20 max-w-[75%] -translate-x-1/2 rounded-full px-2 py-0.5 text-center text-xs font-bold text-paper ${q.bad ? "bg-destructive" : "bg-ink"}`} style={{ left: `${Math.min(70, Math.max(30, q.x))}%`, top: `${q.y}%` }}>
          {q.text}
        </span>
      ))}
    </>
  );
}

function Shell({ id, g, c, children }: { id: string; g: MiniGameText; c: GiftConfig; children: ReactNode }) {
  return (
    <div className="safe-screen flex flex-col bg-sun bg-dots pt-14 text-ink">
      <div className="pr-12">
        <Movable id={id} c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(g.title, c)}</h2></Movable>
      </div>
      {children}
    </div>
  );
}

function Intro({ g, c, emoji, facts, onStart, onSkip }: { g: MiniGameText; c: GiftConfig; emoji: string; facts: string; onStart: () => void; onSkip: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <div className="sticker anim-pop bg-paper p-5 text-lg font-semibold leading-snug">{fill(g.howTo, c)}</div>
      <div className="anim-float text-center text-7xl">{emoji}</div>
      <p className="text-center font-bold">{facts}</p>
      <button className="btn-goofy bg-pop text-xl text-paper" onClick={onStart}>{fill(g.startButton, c)}</button>
      <button className="btn-goofy bg-paper text-base" onClick={onSkip}>{fill(g.skipButton, c)}</button>
    </div>
  );
}

function Hud({ cells, progress, hot }: { cells: string[]; progress: number; hot?: number | undefined }) {
  return (
    <>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center text-sm font-bold">
        {cells.map((t, i) => (
          <span key={i} className={`sticker truncate px-1 py-1 ${hot === i ? "bg-accent-fun text-paper" : "bg-paper"}`}>{t}</span>
        ))}
      </div>
      <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-paper">
        <div className="h-full bg-pop transition-all" style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
      </div>
    </>
  );
}

function Controls({ paused, canPause, onPause, onRestart, onSkip }: { paused: boolean; canPause: boolean; onPause: () => void; onRestart: () => void; onSkip: () => void }) {
  return (
    <div className="mt-2 flex gap-2">
      <button className="btn-mini" disabled={!canPause} onClick={onPause}>{paused ? "▶ Resume" : "⏸ Pause"}</button>
      <button className="btn-mini" onClick={onRestart}>🔁 Restart</button>
      <button className="btn-mini ml-auto" onClick={onSkip}>⏭ Skip</button>
    </div>
  );
}

function Overlays({ paused, ended, won, g, c, stats, onResume, onNext, onRetry }: {
  paused: boolean; ended: boolean; won: boolean; g: MiniGameText; c: GiftConfig; stats: string; onResume: () => void; onNext: () => void; onRetry: () => void;
}) {
  if (ended)
    return (
      <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-paper/95 p-6 text-center">
        <div className="anim-pop text-7xl">{won ? "🏆" : "🫠"}</div>
        <p className="font-display text-2xl font-black">{fill(won ? g.winTitle : g.loseTitle, c)}</p>
        <p className="font-bold">{stats}</p>
        <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={onNext}>{fill(g.nextButton, c)}</button>
        <button className="btn-goofy w-full bg-paper text-lg" onClick={onRetry}>{fill(g.retryButton, c)}</button>
      </div>
    );
  if (paused)
    return (
      <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-paper/90">
        <p className="font-display text-3xl font-black">⏸ Paused</p>
        <button className="btn-goofy bg-pop text-paper" onClick={onResume}>▶ Resume</button>
      </div>
    );
  return null;
}

function Twist({ text }: { text: string | null }) {
  return <div className="mt-1 min-h-[1.75rem]">{text && <p key={text} className="anim-pop rounded-full bg-ink px-3 py-1 text-center text-xs font-bold text-sun">{text}</p>}</div>;
}

function usePauseKey(active: boolean, toggle: () => void) {
  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "p") toggle();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [active, toggle]);
}

/* =====================================================================
   1) KARELA MAARO — whack-a-mole
   ===================================================================== */
type HoleKind = "hit" | "avoid" | "bonus";
type Hole = { id: number; emoji: string; kind: HoleKind; until: number; bonked?: boolean };

export function Whack({ c, onDone }: { c: GiftConfig; onDone: () => void }) {
  const w = c.whack;
  const hits = splitEmoji(w.hitItems);
  const avoid = splitEmoji(w.avoidItems);
  const total = Math.max(5, w.seconds) * 1000;
  const lives0 = Math.max(1, w.lives);
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [paused, setPaused] = useState(false);
  const [twist, setTwist] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [, force] = useState(0);
  const { pops, add, clear } = usePops();
  const fresh = () => ({ holes: Array<Hole | null>(9).fill(null), elapsed: 0, score: 0, lives: lives0, combo: 0, best: 0, id: 0, spawn: 300, twisted: false });
  const s = useRef(fresh());

  useEffect(() => {
    if (phase !== "play" || paused) return;
    let last = performance.now();
    const t = setInterval(() => {
      const st = s.current;
      const now = performance.now();
      const dt = Math.min(100, now - last);
      last = now;
      st.elapsed += dt;
      const fast = st.elapsed > total / 2;
      if (fast && !st.twisted) {
        st.twisted = true;
        setTwist(fill(w.twistLine, c));
        sfx("power");
      }
      const up = Math.max(450, w.upTime) * (fast ? 0.65 : 1) * (1 - 0.15 * (st.elapsed / total));
      st.holes = st.holes.map((h) => {
        if (h && h.until < st.elapsed) {
          if (h.kind === "hit" && !h.bonked) st.combo = 0;
          return null;
        }
        return h;
      });
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = up * (fast ? 0.32 : 0.45) * (0.7 + Math.random() * 0.6);
        const free = st.holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
        const n = fast && Math.random() < 0.4 ? 2 : 1;
        for (const i of shuffle(free).slice(0, n)) {
          const r = Math.random();
          const kind: HoleKind = r < 0.06 && w.bonusItem ? "bonus" : avoid.length && r < 0.3 ? "avoid" : "hit";
          const emoji = kind === "bonus" ? w.bonusItem : (kind === "avoid" ? pick(avoid) : pick(hits)) ?? "🥒";
          st.holes[i] = { id: st.id++, emoji, kind, until: st.elapsed + up * (0.85 + Math.random() * 0.3) };
        }
      }
      force((x) => x + 1);
      if (st.elapsed >= total || st.lives <= 0 || st.score >= w.target) {
        setPhase("end");
        sfx(st.score >= w.target ? "win" : "bad");
      }
    }, 50);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused]);

  const togglePause = useCallback(() => setPaused((p) => !p), []);
  usePauseKey(phase === "play", togglePause);

  const bonk = (i: number) => {
    const st = s.current;
    const h = st.holes[i];
    if (!h || h.bonked || paused || phase !== "play") return;
    h.bonked = true;
    h.until = st.elapsed + 300;
    const x = 18 + (i % 3) * 32;
    const y = 8 + Math.floor(i / 3) * 30;
    if (h.kind === "avoid") {
      st.lives -= 1;
      st.combo = 0;
      add(fill(pick(lines(w.avoidLines)) ?? "Oops", c), x, y, true);
      setShake((n) => n + 1);
      sfx("bad");
      navigator.vibrate?.(60);
    } else {
      st.combo += 1;
      st.best = Math.max(st.best, st.combo);
      const pts = h.kind === "bonus" ? 5 : 1 + Math.floor(st.combo / 5);
      st.score += pts;
      add(`+${pts} ${fill(pick(lines(w.hitLines)) ?? "", c)}`, x, y);
      sfx(h.kind === "bonus" ? "power" : "good");
    }
    force((n) => n + 1);
  };

  const start = () => {
    s.current = fresh();
    clear();
    setTwist(null);
    setPaused(false);
    setPhase("play");
    sfx("click");
  };

  const st = s.current;
  const won = st.score >= w.target;
  return (
    <Shell id="whack.title" g={w} c={c}>
      {phase === "intro" ? (
        <Intro g={w} c={c} emoji="🔨" facts={`Target: ${w.target} · ${w.seconds}s · ${"❤️".repeat(Math.min(lives0, 6))}`} onStart={start} onSkip={onDone} />
      ) : (
        <>
          <Hud cells={[`⭐ ${st.score}`, `⏱ ${Math.max(0, Math.ceil((total - st.elapsed) / 1000))}s`, "💛".repeat(Math.max(0, st.lives)) || "💀", `🔥 ${st.combo}`]} progress={st.score / w.target} hot={st.combo >= 5 ? 3 : undefined} />
          <Controls paused={paused} canPause={phase === "play"} onPause={togglePause} onRestart={start} onSkip={onDone} />
          <Twist text={twist} />
          <div key={shake} className={`sticker relative mt-1 flex-1 select-none overflow-hidden bg-accent-fun/30 p-3 ${shake ? "anim-shake" : ""}`} style={{ minHeight: 360 }}>
            <div className="grid grid-cols-3 gap-3">
              {st.holes.map((h, i) => (
                <button key={i} aria-label={`Gaddha ${i + 1}`} className="relative aspect-square touch-manipulation overflow-hidden rounded-3xl" onPointerDown={() => bonk(i)}>
                  <span className="absolute inset-x-1 bottom-1 h-1/3 rounded-[50%] border-[3px] border-ink bg-ink/80" />
                  {h && (
                    <span key={h.id} className={`anim-peek absolute inset-x-0 bottom-3 text-center text-5xl ${h.bonked ? "anim-squish opacity-60" : ""} ${h.kind === "bonus" ? "drop-shadow-[0_0_8px_var(--sun)]" : ""}`}>
                      <Glyph e={h.emoji} />
                    </span>
                  )}
                  {h?.bonked && <span className="anim-pop absolute inset-0 grid place-items-center text-4xl">💥</span>}
                </button>
              ))}
            </div>
            <Pops pops={pops} />
            <Overlays paused={paused && phase === "play"} ended={phase === "end"} won={won} g={w} c={c} stats={`Score: ${st.score} · Best combo: ${st.best}`} onResume={() => setPaused(false)} onNext={onDone} onRetry={start} />
          </div>
          {phase === "play" && <p className="mt-2 text-center text-sm font-semibold">👆 Bure wale ko maaro · 🎂 aur billi ko chhodo</p>}
        </>
      )}
    </Shell>
  );
}

/* =====================================================================
   2) JODI MILAO — memory match with a sneaky joker
   ===================================================================== */
type Card = { id: number; face: string; joker?: boolean; open: boolean; done: boolean };

export function Memory({ c, onDone }: { c: GiftConfig; onDone: () => void }) {
  const m = c.memory;
  const pics = (m.photos ?? []).filter(isPhoto);
  const faces = (pics.length >= 2 ? pics : splitEmoji(m.pairs)).slice(0, 8);
  const total = Math.max(10, m.seconds) * 1000;
  const build = (): Card[] => {
    const list: Omit<Card, "id">[] = (faces.length ? faces : ["🎂", "🎈"]).flatMap((f) => [
      { face: f, open: false, done: false },
      { face: f, open: false, done: false },
    ]);
    if (m.jokers) list.push({ face: "🃏", joker: true, open: false, done: false }, { face: "🃏", joker: true, open: false, done: false });
    return shuffle(list).map((x, i) => ({ ...x, id: i }));
  };
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [paused, setPaused] = useState(false);
  const [cards, setCards] = useState<Card[]>(build);
  const [first, setFirst] = useState<number | null>(null);
  const [lock, setLock] = useState(false);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const pairsTotal = cards.filter((x) => !x.joker).length / 2;
  const matched = cards.filter((x) => !x.joker && x.done).length / 2;
  const won = matched === pairsTotal && pairsTotal > 0;

  useEffect(() => {
    if (phase !== "play" || paused) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      setElapsed((e) => e + (now - last));
      last = now;
    }, 200);
    return () => clearInterval(t);
  }, [phase, paused]);
  useEffect(() => {
    if (phase === "play" && (elapsed >= total || won)) {
      setPhase("end");
      sfx(won ? "win" : "bad");
    }
  }, [elapsed, total, won, phase]);

  const togglePause = useCallback(() => setPaused((p) => !p), []);
  usePauseKey(phase === "play", togglePause);

  const flip = (id: number) => {
    const card = cards.find((x) => x.id === id);
    if (!card || lock || paused || phase !== "play" || card.open || card.done) return;
    sfx("click");
    if (card.joker) {
      // the joker: reveal it, close everything open, shuffle all unsolved cards
      setLock(true);
      setFirst(null);
      setCards((cs) => cs.map((x) => (x.id === id ? { ...x, open: true, done: true } : x)));
      setMsg(fill(m.jokerLine, c));
      setShake((n) => n + 1);
      sfx("bad");
      setTimeout(() => {
        setCards((cs) => {
          const slots = cs.map((x, i) => (x.done ? -1 : i)).filter((i) => i >= 0);
          const moving = shuffle(slots.map((i) => ({ ...cs[i]!, open: false })));
          const out = [...cs];
          slots.forEach((slot, k) => (out[slot] = moving[k]!));
          return out;
        });
        setLock(false);
      }, 700);
      return;
    }
    const opened = cards.map((x) => (x.id === id ? { ...x, open: true } : x));
    if (first === null) {
      setCards(opened);
      setFirst(id);
      return;
    }
    setMoves((n) => n + 1);
    const a = cards.find((x) => x.id === first)!;
    setFirst(null);
    if (a.face === card.face) {
      setCards(opened.map((x) => (x.id === id || x.id === first ? { ...x, done: true } : x)));
      setCombo((n) => n + 1);
      setMsg(fill(pick(lines(m.matchLines)) ?? "✅", c) + (combo >= 1 ? ` · 🔥 x${combo + 1}` : ""));
      sfx("good");
    } else {
      setCards(opened);
      setLock(true);
      setCombo(0);
      setMsg(fill(pick(lines(m.missLines)) ?? "❌", c));
      setTimeout(() => {
        setCards((cs) => cs.map((x) => (x.id === id || x.id === a.id ? { ...x, open: false } : x)));
        setLock(false);
      }, 800);
    }
  };

  const start = () => {
    setCards(build());
    setFirst(null);
    setLock(false);
    setMoves(0);
    setCombo(0);
    setElapsed(0);
    setMsg(null);
    setPaused(false);
    setPhase("play");
    sfx("click");
  };

  const stars = moves <= pairsTotal + 2 ? "⭐⭐⭐" : moves <= pairsTotal * 2 ? "⭐⭐" : "⭐";
  const cols = cards.length % 4 === 0 ? 4 : cards.length % 3 === 0 ? 3 : 4;
  return (
    <Shell id="memory.title" g={m} c={c}>
      {phase === "intro" ? (
        <Intro g={m} c={c} emoji="🃏" facts={`${faces.length} jodiyan · ${m.seconds}s${m.jokers ? " · 🃏 x2 (bachke!)" : ""}`} onStart={start} onSkip={onDone} />
      ) : (
        <>
          <Hud cells={[`🤝 ${matched}/${pairsTotal}`, `⏱ ${Math.max(0, Math.ceil((total - elapsed) / 1000))}s`, `👣 ${moves}`, `🔥 ${combo}`]} progress={matched / Math.max(1, pairsTotal)} hot={combo >= 2 ? 3 : undefined} />
          <Controls paused={paused} canPause={phase === "play"} onPause={togglePause} onRestart={start} onSkip={onDone} />
          <Twist text={msg} />
          <div key={shake} className={`sticker relative mt-1 flex-1 select-none overflow-hidden bg-paper p-3 ${shake ? "anim-shake" : ""}`} style={{ minHeight: 360 }}>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {cards.map((k) => (
                <button key={k.id} aria-label={k.open || k.done ? `Card ${k.face}` : "Band patta"} className="card-3d aspect-[3/4] touch-manipulation" onClick={() => flip(k.id)}>
                  <span className={`card-inner ${k.open || k.done ? "is-flipped" : ""}`}>
                    <span className="card-face sticker grid place-items-center bg-pop text-3xl text-paper">❓</span>
                    <span className={`card-face card-back sticker grid place-items-center text-4xl ${k.joker ? "bg-destructive" : k.done ? "bg-sun" : "bg-paper"}`}><Glyph e={k.face} /></span>
                  </span>
                </button>
              ))}
            </div>
            <Overlays paused={paused && phase === "play"} ended={phase === "end"} won={won} g={m} c={c} stats={`Moves: ${moves} · ${won ? stars : `${matched}/${pairsTotal} jodiyan`}`} onResume={() => setPaused(false)} onNext={onDone} onRetry={start} />
          </div>
          {phase === "play" && <p className="mt-2 text-center text-sm font-semibold">👆 Do patte palto · 🃏 se door raho</p>}
        </>
      )}
    </Shell>
  );
}

/* =====================================================================
   3) CAKE TOWER — timing stacker
   ===================================================================== */
type Layer = { x: number; w: number };
type Falling = { id: number; x: number; w: number; bottom: number; color: number };
const LAYER_COLORS = ["var(--pop)", "var(--sun)", "var(--accent-fun, #14b8a6)", "var(--finale)"];
const H = 30; // px per layer

export function Stacker({ c, onDone }: { c: GiftConfig; onDone: () => void }) {
  const k = c.stacker;
  const target = Math.max(3, k.target);
  const lives0 = Math.max(1, k.lives);
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [paused, setPaused] = useState(false);
  const [twist, setTwist] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [falling, setFalling] = useState<Falling[]>([]);
  const [, force] = useState(0);
  const { pops, add, clear } = usePops();
  const fresh = () => ({ layers: [{ x: 22, w: 56 }] as Layer[], cur: { x: 0, w: 56, dir: 1 }, lives: lives0, perfect: 0, bestPerfect: 0, fid: 0, twisted: false });
  const s = useRef(fresh());

  useEffect(() => {
    if (phase !== "play" || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const st = s.current;
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      const level = st.layers.length - 1;
      const v = 0.85 * Math.max(0.2, k.speed) * (1 + level * 0.07) * (st.twisted ? 1.35 : 1);
      st.cur.x += st.cur.dir * v * dt;
      if (st.cur.x <= 0) {
        st.cur.x = 0;
        st.cur.dir = 1;
      } else if (st.cur.x + st.cur.w >= 100) {
        st.cur.x = 100 - st.cur.w;
        st.cur.dir = -1;
      }
      force((n) => n + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused]);

  const drop = () => {
    const st = s.current;
    if (phase !== "play" || paused) return;
    const prev = st.layers[st.layers.length - 1]!;
    const cur = st.cur;
    const left = Math.max(cur.x, prev.x);
    const right = Math.min(cur.x + cur.w, prev.x + prev.w);
    const overlap = right - left;
    const level = st.layers.length;
    const y = Math.max(5, 80 - Math.min(level, 8) * 8);
    const fall = (x: number, w: number) => {
      const f = { id: st.fid++, x, w, bottom: level * H, color: level % LAYER_COLORS.length };
      setFalling((l) => [...l, f]);
      setTimeout(() => setFalling((l) => l.filter((q) => q.id !== f.id)), 900);
    };
    if (overlap < 3) {
      fall(cur.x, cur.w);
      st.lives -= 1;
      st.perfect = 0;
      add(fill(pick(lines(k.missLines)) ?? "Oops", c), 50, y, true);
      setShake((n) => n + 1);
      sfx("bad");
      navigator.vibrate?.(70);
      st.cur = { x: cur.dir > 0 ? 0 : 100 - cur.w, w: cur.w, dir: cur.dir };
      if (st.lives <= 0) {
        setPhase("end");
      }
      force((n) => n + 1);
      return;
    }
    let layer: Layer;
    if (Math.abs(cur.x - prev.x) < 2.2) {
      st.perfect += 1;
      st.bestPerfect = Math.max(st.bestPerfect, st.perfect);
      const grow = st.perfect % 3 === 0 ? 4 : 0;
      layer = { x: Math.max(0, prev.x - grow / 2), w: Math.min(70, prev.w + grow) };
      add(fill(pick(lines(k.perfectLines)) ?? "PERFECT", c) + (grow ? " · +size!" : ""), 50, y);
      sfx("power");
    } else {
      st.perfect = 0;
      layer = { x: left, w: overlap };
      if (cur.x < prev.x) fall(cur.x, prev.x - cur.x);
      else fall(right, cur.x + cur.w - right);
      add(fill(pick(lines(k.trimLines)) ?? "✂️", c), 50, y);
      sfx("good");
    }
    st.layers.push(layer);
    const built = st.layers.length - 1;
    if (built === Math.ceil(target / 2) && !st.twisted) {
      st.twisted = true;
      setTwist(fill(k.twistLine, c));
      setShake((n) => n + 1);
    }
    const dir = built % 2 ? -1 : 1;
    st.cur = { x: dir > 0 ? 0 : 100 - layer.w, w: layer.w, dir };
    if (built >= target) {
      setPhase("end");
      sfx("win");
    }
    force((n) => n + 1);
  };

  useEffect(() => {
    if (phase !== "play") return;
    const kd = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        drop();
      }
    };
    window.addEventListener("keydown", kd);
    return () => window.removeEventListener("keydown", kd);
  });
  const togglePause = useCallback(() => setPaused((p) => !p), []);
  usePauseKey(phase === "play", togglePause);

  const start = () => {
    s.current = fresh();
    clear();
    setFalling([]);
    setTwist(null);
    setPaused(false);
    setPhase("play");
    sfx("click");
  };

  const st = s.current;
  const built = st.layers.length - 1;
  const won = built >= target;
  const visibleRows = 9;
  const offset = Math.max(0, st.layers.length + 1 - visibleRows) * H;
  const block = (l: Layer, i: number, extra = "") => (
    <div
      key={i}
      className={`absolute h-[30px] overflow-hidden rounded-md border-[3px] border-ink ${extra}`}
      style={{ left: `${l.x}%`, width: `${l.w}%`, bottom: 16 + i * H - offset, background: i === 0 ? "var(--ink)" : LAYER_COLORS[i % LAYER_COLORS.length] }}
    >
      {i > 0 && <span className="absolute inset-x-0 top-0 h-2 bg-paper/70" />}
    </div>
  );

  return (
    <Shell id="stacker.title" g={k} c={c}>
      {phase === "intro" ? (
        <Intro g={k} c={c} emoji="🏗️" facts={`${target} layers · ${"❤️".repeat(Math.min(lives0, 6))} lives`} onStart={start} onSkip={onDone} />
      ) : (
        <>
          <Hud cells={[`🎂 ${built}/${target}`, "💛".repeat(Math.max(0, st.lives)) || "💀", `🎯 ${st.perfect}`, `📏 ${Math.round(st.cur.w)}`]} progress={built / target} hot={st.perfect >= 2 ? 2 : undefined} />
          <Controls paused={paused} canPause={phase === "play"} onPause={togglePause} onRestart={start} onSkip={onDone} />
          <Twist text={twist} />
          <div
            key={shake}
            className={`sticker relative mt-1 flex-1 touch-none select-none overflow-hidden bg-paper ${shake ? "anim-shake" : ""}`}
            style={{ minHeight: 360 }}
            onPointerDown={drop}
            role="button"
            aria-label="Layer giraao"
          >
            <div className={`absolute inset-0 ${st.twisted && phase === "play" ? "anim-wobble" : ""}`}>
              {st.layers.map((l, i) => block(l, i))}
              {phase === "play" && block({ x: st.cur.x, w: st.cur.w }, st.layers.length, "shadow-[0_4px_0_0_var(--ink)]")}
              {won && (
                <span className="anim-pop absolute -translate-x-1/2 text-4xl" style={{ left: `${st.layers.at(-1)!.x + st.layers.at(-1)!.w / 2}%`, bottom: 16 + st.layers.length * H - offset - 4 }}>🕯️</span>
              )}
              {falling.map((f) => (
                <div key={f.id} className="anim-piece-fall absolute h-[30px] rounded-md border-[3px] border-ink" style={{ left: `${f.x}%`, width: `${f.w}%`, bottom: 16 + f.bottom - offset, background: LAYER_COLORS[f.color] }} />
              ))}
            </div>
            {phase === "play" && built === 0 && <p className="pointer-events-none absolute inset-x-0 top-4 text-center font-hand text-2xl">👆 Tap = giraao!</p>}
            <Pops pops={pops} />
            <Overlays paused={paused && phase === "play"} ended={phase === "end"} won={won} g={k} c={c} stats={`Layers: ${built}/${target} · Perfect streak: ${st.bestPerfect}`} onResume={() => setPaused(false)} onNext={onDone} onRetry={start} />
          </div>
          {phase === "play" && <p className="mt-2 text-center text-sm font-semibold">👆 Kahin bhi tap karo · ⌨️ Space / Enter</p>}
        </>
      )}
    </Shell>
  );
}
