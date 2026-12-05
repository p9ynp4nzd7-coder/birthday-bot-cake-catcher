import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fill, pick, type GiftConfig } from "@/lib/gift-config";
import { answerMatches, cleanWords, meterSequence, parseChoice, segments } from "@/lib/game-rules";
import { CAT_IMG, Glyph, Movable, isPhoto, playNotes, sfx, stopNotes } from "./fx";

const shuffle = <T,>(a: T[]): T[] => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j]!, x[i]!];
  }
  return x;
};

const Confetti = ({ n = 30 }: { n?: number }) => (
  <div className="anim-confetti pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className="absolute text-2xl" style={{ left: `${(i * 37) % 100}%`, top: 0, animation: `fall ${3 + (i % 3)}s linear ${(i % 7) * 0.3}s infinite` }}>
        {["🎉", "🎊", "✨", "⭐", "🎈"][i % 5]}
      </span>
    ))}
  </div>
);

function Screen({ id, title, c, bg = "bg-paper", children }: { id: string; title: string; c: GiftConfig; bg?: string; children: ReactNode }) {
  return (
    <div className={`safe-screen flex flex-col gap-4 ${bg} bg-dots pt-16`}>
      <div className="pr-12">
        <Movable id={id} c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(title, c)}</h2></Movable>
      </div>
      {children}
    </div>
  );
}

const Note = ({ children, tone = "bg-paper" }: { children: ReactNode; tone?: string }) => <p className={`sticker anim-pop p-3 text-center font-bold text-ink ${tone}`}>{children}</p>;
const NextBtn = ({ label, onClick, tone = "bg-pop text-paper" }: { label: string; onClick: () => void; tone?: string }) => (
  <button className={`btn-goofy mt-auto w-full text-lg ${tone}`} onClick={onClick}>{label}</button>
);

/* =================== Kitna jaante ho? (how well do you know me + memory quiz) =================== */
export function KnowMe({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const k = c.knowMe;
  const qs = useMemo(() => k.questions.map(parseChoice).filter((x) => x.q && x.options.length >= 2), [k.questions]);
  const orders = useMemo(() => qs.map((q) => shuffle(q.options.map((_, i) => i))), [qs]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [line, setLine] = useState("");
  const q = qs[i];
  const done = i >= qs.length;

  const answer = (idx: number) => {
    if (picked !== null || !q) return;
    setPicked(idx);
    const right = idx === q.correct;
    if (right) setScore((s) => s + 1);
    setLine(fill((right ? pick(k.rightLines) : pick(k.wrongLines)) ?? "", c));
    sfx(right ? "good" : "bad");
  };

  return (
    <Screen id="knowMe.title" title={k.title} c={c} bg="bg-sun">
      {!done && q ? (
        <>
          {i === 0 && picked === null && <p className="sticker bg-paper p-3 font-semibold">{fill(k.intro, c)}</p>}
          <div className="flex items-center justify-between font-bold">
            <span>Sawaal {i + 1}/{qs.length} · ✅ {score}</span>
            <button className="btn-mini" onClick={onNext}>⏭ Skip</button>
          </div>
          <div key={i} className="sticker anim-pop bg-paper p-4 text-xl font-black">{fill(q.q, c)}</div>
          <div className="grid gap-3">
            {orders[i]!.map((idx) => {
              const shown = picked !== null;
              const tone = !shown ? "bg-paper" : idx === q.correct ? "bg-accent-fun text-paper" : idx === picked ? "bg-destructive text-paper" : "bg-paper opacity-60";
              return (
                <button key={idx} className={`btn-goofy text-left text-lg ${tone}`} onClick={() => answer(idx)}>
                  {fill(q.options[idx]!, c)} {shown && idx === q.correct && "✅"}{shown && idx === picked && idx !== q.correct && "❌"}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <>
              <Note>{line}</Note>
              <button className="btn-goofy w-full bg-ink text-lg text-paper" onClick={() => { setPicked(null); setI((x) => x + 1); }}>
                {i + 1 < qs.length ? "Agla sawaal ➡️" : "Result dikhao 📜"}
              </button>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Confetti n={20} />
          <div className="anim-pop text-8xl">{score >= qs.length / 2 ? "🏆" : "🫠"}</div>
          <p className="font-display text-2xl font-black">{fill(k.resultTitle, c).replaceAll("{score}", String(score)).replaceAll("{total}", String(qs.length))}</p>
          <p className="sticker bg-paper p-4 font-semibold">{fill(k.resultBody, c)}</p>
          <NextBtn label={fill(k.nextButton, c)} onClick={onNext} />
        </div>
      )}
    </Screen>
  );
}

/* =================== Dhun pehchano (guess the tune) =================== */
export function Songs({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const s = c.songs;
  const tunes = useMemo(
    () => s.tunes.map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0] && p[1]).map((p) => ({ title: p[0]!, notes: p[1]! })),
    [s.tunes],
  );
  const rounds = useMemo(
    () => tunes.map((t, i) => ({ ...t, options: shuffle([i, ...shuffle(tunes.map((_, j) => j).filter((j) => j !== i)).slice(0, 3)]) })),
    [tunes],
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { stopNotes(); clearTimeout(timer.current); }, []);
  const r = rounds[i];
  const done = i >= rounds.length;

  const play = () => {
    if (!r) return;
    const ms = playNotes(r.notes);
    setPlaying(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPlaying(false), ms);
  };
  const answer = (j: number) => {
    if (picked !== null) return;
    setPicked(j);
    if (j === i) setScore((x) => x + 1);
    sfx(j === i ? "good" : "bad");
  };

  return (
    <Screen id="songs.title" title={s.title} c={c} bg="bg-accent-fun">
      {!done && r ? (
        <>
          {i === 0 && picked === null && <p className="sticker bg-paper p-3 font-semibold">{fill(s.hint, c)}</p>}
          <div className="flex items-center justify-between font-bold text-paper">
            <span>Dhun {i + 1}/{rounds.length} · ✅ {score}</span>
            <button className="btn-mini text-ink" onClick={onNext}>⏭ Skip</button>
          </div>
          <button key={i} className={`btn-goofy w-full bg-sun py-6 text-2xl ${playing ? "anim-wobble" : "anim-pop"}`} onClick={play}>
            {playing ? "🎶 🤖 La la la..." : fill(s.playButton, c)}
          </button>
          <div className="grid grid-cols-2 gap-3">
            {r.options.map((j) => {
              const shown = picked !== null;
              const tone = !shown ? "bg-paper" : j === i ? "bg-sun" : j === picked ? "bg-destructive text-paper" : "bg-paper opacity-60";
              return <button key={j} className={`btn-goofy text-base ${tone}`} onClick={() => answer(j)}>{fill(tunes[j]!.title, c)}</button>;
            })}
          </div>
          {picked !== null && (
            <>
              <Note>{fill(picked === i ? s.rightLine : s.wrongLine, c)}</Note>
              <button className="btn-goofy w-full bg-ink text-lg text-paper" onClick={() => { stopNotes(); setPicked(null); setI((x) => x + 1); }}>
                {i + 1 < rounds.length ? "Agli dhun ➡️" : "Result 🎧"}
              </button>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Confetti n={20} />
          <div className="anim-pop text-8xl">🎧</div>
          <p className="font-display text-2xl font-black text-paper">{fill(s.resultTitle, c).replaceAll("{score}", String(score)).replaceAll("{total}", String(rounds.length))}</p>
          <NextBtn label={fill(s.nextButton, c)} onClick={onNext} tone="bg-sun text-ink" />
        </div>
      )}
    </Screen>
  );
}

/* =================== Photo jigsaw =================== */
export function Jigsaw({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const j = c.jigsaw;
  const photo = j.photo && isPhoto(j.photo) ? j.photo : CAT_IMG;
  const n = Math.min(5, Math.max(2, Math.round(j.size || 3)));
  const make = () => {
    let p = shuffle(Array.from({ length: n * n }, (_, i) => i));
    while (p.every((v, i) => v === i)) p = shuffle(p);
    return p;
  };
  const [tiles, setTiles] = useState<number[]>(make);
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [ratio, setRatio] = useState(1);
  useEffect(() => {
    const img = new Image();
    img.onload = () => img.naturalWidth && setRatio(Math.min(1.6, Math.max(0.6, img.naturalWidth / img.naturalHeight)));
    img.src = photo;
  }, [photo]);
  const solved = tiles.every((v, i) => v === i);

  const tap = (pos: number) => {
    if (solved) return;
    if (sel === null) return setSel(pos);
    if (sel === pos) return setSel(null);
    setTiles((t) => {
      const x = [...t];
      [x[sel], x[pos]] = [x[pos]!, x[sel]!];
      if (x.every((v, i) => v === i)) sfx("win");
      else sfx("click");
      return x;
    });
    setMoves((m) => m + 1);
    setSel(null);
  };

  return (
    <Screen id="jigsaw.title" title={j.title} c={c}>
      <p className="font-semibold">{fill(j.hint, c)}</p>
      <div className="flex items-center justify-between font-bold">
        <span>👣 Moves: {moves}</span>
        <span className="flex items-center gap-2 text-sm">Asli photo: <img src={photo} alt="" className="h-10 w-10 rounded border-2 border-ink object-cover" /></span>
      </div>
      <Movable id="jigsaw.board" c={c}>
        <div className="sticker mx-auto grid w-full gap-0.5 overflow-hidden bg-ink p-0.5" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, aspectRatio: String(ratio) }}>
          {tiles.map((t, pos) => (
            <button
              key={pos}
              aria-label={`Tukda ${pos + 1}`}
              onClick={() => tap(pos)}
              className={`h-full w-full transition-transform ${sel === pos ? "z-10 scale-95 outline outline-4 outline-sun" : ""}`}
              style={{
                backgroundImage: `url("${photo}")`,
                backgroundSize: `${n * 100}% ${n * 100}%`,
                backgroundPosition: `${((t % n) / (n - 1)) * 100}% ${(Math.floor(t / n) / (n - 1)) * 100}%`,
              }}
            />
          ))}
        </div>
      </Movable>
      {solved && (
        <>
          <Confetti />
          <Note tone="bg-sun">{fill(j.doneMessage, c)}</Note>
        </>
      )}
      <NextBtn label={solved ? fill(j.nextButton, c) : "Bas, aage chalo ⏭"} onClick={onNext} />
    </Screen>
  );
}

/* =================== Word search =================== */
const DIRS: [number, number][] = [[0, 1], [1, 0], [1, 1], [-1, 1]];
function buildGrid(words: string[], size: number) {
  const g: string[][] = Array.from({ length: size }, () => Array(size).fill(""));
  const placed: string[] = [];
  for (const w of words) {
    for (let tries = 0; tries < 300; tries++) {
      const [dr, dc] = DIRS[Math.floor(Math.random() * DIRS.length)]!;
      const r0 = Math.floor(Math.random() * size), c0 = Math.floor(Math.random() * size);
      const rEnd = r0 + dr * (w.length - 1), cEnd = c0 + dc * (w.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd >= size) continue;
      let ok = true;
      for (let k = 0; k < w.length; k++) {
        const cell = g[r0 + dr * k]![c0 + dc * k]!;
        if (cell && cell !== w[k]) { ok = false; break; }
      }
      if (!ok) continue;
      for (let k = 0; k < w.length; k++) g[r0 + dr * k]![c0 + dc * k] = w[k]!;
      placed.push(w);
      break;
    }
  }
  const ABC = "ABCDEFGHIJKLMNOPRSTUY";
  for (const row of g) for (let k = 0; k < size; k++) if (!row[k]) row[k] = ABC[Math.floor(Math.random() * ABC.length)]!;
  return { g, placed };
}

export function WordSearch({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const w = c.wordSearch;
  const size = Math.min(12, Math.max(6, Math.round(w.size || 9)));
  const words = useMemo(() => cleanWords(fill(w.words, c), size), [w.words, size, c]);
  const [{ g, placed }] = useState(() => buildGrid(words, size));
  const [start, setStart] = useState<[number, number] | null>(null);
  const [foundCells, setFoundCells] = useState<Set<string>>(new Set());
  const [found, setFound] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const all = placed.length > 0 && found.length === placed.length;

  const tap = (r: number, col: number) => {
    if (!start) return setStart([r, col]);
    const [r0, c0] = start;
    setStart(null);
    const dr = Math.sign(r - r0), dc = Math.sign(col - c0);
    const len = Math.max(Math.abs(r - r0), Math.abs(col - c0)) + 1;
    const straight = r0 === r || c0 === col || Math.abs(r - r0) === Math.abs(col - c0);
    if (!straight || len < 2) return;
    const cells: string[] = [];
    let word = "";
    for (let k = 0; k < len; k++) {
      word += g[r0 + dr * k]![c0 + dc * k];
      cells.push(`${r0 + dr * k}-${c0 + dc * k}`);
    }
    const rev = word.split("").reverse().join("");
    const hit = placed.find((p) => (p === word || p === rev) && !found.includes(p));
    if (hit) {
      setFound((f) => [...f, hit]);
      setFoundCells((s) => new Set([...s, ...cells]));
      setMsg(`${fill(w.foundLine, c)} ${hit}`);
      sfx("good");
    } else {
      setMsg("Nahi mila, phir try karo 🔍");
      sfx("bad");
    }
  };

  return (
    <Screen id="wordSearch.title" title={w.title} c={c}>
      <p className="font-semibold">{fill(w.hint, c)}</p>
      <div className="flex flex-wrap gap-2">
        {placed.map((p) => (
          <span key={p} className={`rounded-full border-2 border-ink px-2 py-0.5 text-sm font-black ${found.includes(p) ? "bg-accent-fun text-paper line-through" : "bg-paper"}`}>{p}</span>
        ))}
      </div>
      <div className="sticker grid select-none gap-0.5 bg-paper p-1" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {g.map((row, r) =>
          row.map((ch, col) => {
            const isStart = start?.[0] === r && start?.[1] === col;
            const isFound = foundCells.has(`${r}-${col}`);
            return (
              <button key={`${r}-${col}`} onClick={() => tap(r, col)}
                className={`aspect-square rounded text-sm font-black sm:text-base ${isStart ? "bg-pop text-paper" : isFound ? "bg-sun" : "bg-paper active:bg-sun/50"}`}>
                {ch}
              </button>
            );
          }),
        )}
      </div>
      <div className="min-h-[3rem]">{msg && <Note key={msg + found.length}>{msg}</Note>}</div>
      {all && <><Confetti /><Note tone="bg-accent-fun text-paper">{fill(w.doneLine, c)}</Note></>}
      <NextBtn label={all ? fill(w.nextButton, c) : "Bas, aage chalo ⏭"} onClick={onNext} />
    </Screen>
  );
}

/* =================== Scrambled words =================== */
export function Scramble({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const s = c.scramble;
  const words = useMemo(
    () => s.words.map((l) => l.split("|").map((x) => x.trim())).map((p) => ({ word: (p[0] ?? "").toUpperCase().replace(/[^A-Z]/g, ""), hint: p[1] ?? "" })).filter((x) => x.word.length >= 2),
    [s.words],
  );
  const mix = (w: string) => {
    let m = shuffle(w.split(""));
    for (let t = 0; t < 10 && m.join("") === w; t++) m = shuffle(m);
    return m;
  };
  const [i, setI] = useState(0);
  const [letters, setLetters] = useState<string[]>(() => mix(words[0]?.word ?? ""));
  const [used, setUsed] = useState<number[]>([]);
  const [state, setState] = useState<"play" | "right" | "wrong">("play");
  const [line, setLine] = useState("");
  const [showHint, setShowHint] = useState(false);
  const cur = words[i];
  const done = i >= words.length;
  const typed = used.map((u) => letters[u]).join("");

  const go = (n: number) => {
    setI(n);
    setLetters(mix(words[n]?.word ?? ""));
    setUsed([]);
    setState("play");
    setShowHint(false);
  };
  const tap = (k: number) => {
    if (!cur || state === "right" || used.includes(k)) return;
    const nu = [...used, k];
    setUsed(nu);
    sfx("click");
    if (nu.length === cur.word.length) {
      const guess = nu.map((u) => letters[u]).join("");
      if (guess === cur.word) {
        setState("right");
        setLine(fill(pick(s.rightLines) ?? "✅", c));
        sfx("good");
      } else {
        setState("wrong");
        sfx("bad");
        setTimeout(() => { setUsed([]); setState("play"); }, 700);
      }
    }
  };

  return (
    <Screen id="scramble.title" title={s.title} c={c} bg="bg-sun">
      {!done && cur ? (
        <>
          <p className="font-semibold">{fill(s.hint, c)}</p>
          <div className="flex items-center justify-between font-bold">
            <span>Word {i + 1}/{words.length}</span>
            <button className="btn-mini" onClick={() => go(i + 1)}>⏭ Ye wala skip</button>
          </div>
          <div className={`sticker flex min-h-[4rem] items-center justify-center gap-1 bg-paper p-3 font-display text-3xl font-black tracking-widest ${state === "wrong" ? "anim-shake text-destructive" : ""}`}>
            {typed || <span className="text-base font-semibold opacity-50">Akshar tap karo 👇</span>}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {letters.map((l, k) => (
              <button key={k} disabled={used.includes(k)} onClick={() => tap(k)}
                className="btn-goofy h-14 w-14 bg-paper p-0 text-2xl font-black disabled:opacity-30">{l}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-mini flex-1" onClick={() => setUsed((u) => u.slice(0, -1))}>⌫ Hatao</button>
            <button className="btn-mini flex-1" onClick={() => setShowHint(true)}>💡 Hint</button>
          </div>
          {showHint && cur.hint && <Note>{fill(cur.hint, c)}</Note>}
          {state === "wrong" && <p className="text-center font-bold">{fill(s.wrongLine, c)}</p>}
          {state === "right" && (
            <>
              <Note tone="bg-accent-fun text-paper">{line}</Note>
              <button className="btn-goofy w-full bg-ink text-lg text-paper" onClick={() => go(i + 1)}>{i + 1 < words.length ? "Agla word ➡️" : "Ho gaya 🎉"}</button>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Confetti n={20} />
          <div className="anim-pop text-8xl">🧠</div>
          <Note>{fill(s.doneLine, c)}</Note>
          <NextBtn label={fill(s.nextButton, c)} onClick={onNext} />
        </div>
      )}
    </Screen>
  );
}

/* =================== Cake decorating =================== */
type Topping = { id: number; e: string; x: number; y: number };
export function CakeDecor({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const d = c.cakeDecor;
  const tops = segments(d.toppings).slice(0, 14);
  const [sel, setSel] = useState(tops[0] ?? "🍓");
  const [items, setItems] = useState<Topping[]>([]);
  const [rating, setRating] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const nextId = useRef(0);

  const posOf = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: Math.min(95, Math.max(5, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(95, Math.max(5, ((e.clientY - r.top) / r.height) * 100)) };
  };

  return (
    <Screen id="cakeDecor.title" title={d.title} c={c}>
      <p className="font-semibold">{fill(d.hint, c)}</p>
      <div
        ref={box}
        className="sticker relative aspect-square w-full touch-none select-none overflow-hidden bg-accent-fun/30"
        onPointerDown={(e) => {
          if (rating) return;
          const p = posOf(e);
          setItems((it) => [...it.slice(-40), { id: nextId.current++, e: sel, ...p }]);
          sfx("click");
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          const p = posOf(e);
          setItems((it) => it.map((t) => (t.id === drag.current ? { ...t, ...p } : t)));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        {/* the cake */}
        <div className="pointer-events-none absolute inset-x-[12%] bottom-[10%] flex flex-col items-center">
          <div className="h-[18cqw] w-[60%] rounded-t-2xl border-[3px] border-ink bg-paper" />
          <div className="h-[20cqw] w-[80%] rounded-t-xl border-[3px] border-t-0 border-ink bg-pop/80" />
          <div className="h-[22cqw] w-full rounded-b-lg border-[3px] border-t-0 border-ink bg-sun" />
          <div className="h-3 w-[110%] rounded-full border-[3px] border-ink bg-paper" />
        </div>
        {items.map((t) => (
          <span key={t.id} className="anim-pop absolute -translate-x-1/2 -translate-y-1/2 cursor-grab text-4xl"
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            onPointerDown={(e) => { e.stopPropagation(); drag.current = t.id; (e.currentTarget.parentElement as HTMLElement).setPointerCapture(e.pointerId); }}>
            <Glyph e={t.e} />
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tops.map((t) => (
          <button key={t} onClick={() => setSel(t)} aria-label={`Topping ${t}`}
            className={`grid h-12 w-12 place-items-center rounded-xl border-[3px] border-ink text-2xl ${sel === t ? "bg-sun" : "bg-paper"}`}><Glyph e={t} /></button>
        ))}
      </div>
      <div className="flex gap-2">
        <button className="btn-mini flex-1" onClick={() => setItems((it) => it.slice(0, -1))}>↩️ Undo</button>
        <button className="btn-mini flex-1" onClick={() => { setItems([]); setRating(null); }}>🧽 Saaf karo</button>
      </div>
      {rating ? (
        <>
          <Confetti />
          <Note tone="bg-sun">{rating}</Note>
          <NextBtn label={fill(d.nextButton, c)} onClick={onNext} />
        </>
      ) : (
        <NextBtn label={fill(d.doneButton, c)} onClick={() => { setRating(fill(pick(d.ratings) ?? "10/10 🎂", c)); sfx("win"); }} tone="bg-accent-fun text-paper" />
      )}
    </Screen>
  );
}

/* =================== Scratch card =================== */
export function Scratch({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const s = c.scratch;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const down = useRef(false);
  const moves = useRef(0);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const w = cv.offsetWidth, h = cv.offsetHeight;
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d")!;
    g.fillStyle = c.theme.sun;
    g.fillRect(0, 0, w, h);
    g.fillStyle = c.theme.ink;
    for (let i = 0; i < 40; i++) g.fillText("✦", Math.random() * w, Math.random() * h);
    g.font = "bold 22px system-ui";
    g.textAlign = "center";
    g.fillText("👆 Yahan ragdo! 🪙", w / 2, h / 2);
  }, [c.theme.sun, c.theme.ink]);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!down.current || done) return;
    const cv = canvas.current!;
    const r = cv.getBoundingClientRect();
    const g = cv.getContext("2d")!;
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(e.clientX - r.left, e.clientY - r.top, 24, 0, Math.PI * 2);
    g.fill();
    if (++moves.current % 10 === 0) {
      const data = g.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 40) { total++; if (data[i] === 0) clear++; }
      if (clear / total > 0.5) { setDone(true); sfx("win"); }
    }
  };

  return (
    <Screen id="scratch.title" title={s.title} c={c} bg="bg-finale">
      <p className="font-semibold text-paper">{fill(s.hint, c)}</p>
      <Movable id="scratch.card" c={c}>
        <div className="sticker relative aspect-[4/3] w-full overflow-hidden bg-paper">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center">
            <p className="whitespace-pre-line text-xl font-black leading-snug">{fill(s.message, c)}</p>
            {s.reward && <p className="text-sm font-semibold">{fill(s.reward, c)}</p>}
          </div>
          <canvas
            ref={canvas}
            aria-label="Scratch card"
            className={`absolute inset-0 h-full w-full touch-none transition-opacity duration-700 ${done ? "pointer-events-none opacity-0" : ""}`}
            onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); scratch(e); }}
            onPointerMove={scratch}
            onPointerUp={() => (down.current = false)}
          />
        </div>
      </Movable>
      {done && <Confetti />}
      {!done && <button className="text-sm font-bold text-paper underline" onClick={() => setDone(true)}>Ragadne ka mann nahi? Seedha dikhao</button>}
      <NextBtn label={fill(s.nextButton, c)} onClick={onNext} tone="bg-sun text-ink" />
    </Screen>
  );
}

/* =================== Treasure hunt =================== */
export function Treasure({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const t = c.treasure;
  const clues = useMemo(() => t.clues.map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0] && p[1]).map((p) => ({ riddle: p[0]!, answer: p[1]!, hint: p[2] ?? "" })), [t.clues]);
  const [i, setI] = useState(0);
  const [val, setVal] = useState("");
  const [wrong, setWrong] = useState(0);
  const [hint, setHint] = useState(false);
  const cur = clues[i];
  const done = i >= clues.length;

  const check = () => {
    if (!cur) return;
    if (answerMatches(val, cur.answer)) {
      sfx("win");
      setI((x) => x + 1);
      setVal("");
      setWrong(0);
      setHint(false);
    } else {
      sfx("bad");
      setWrong((w) => w + 1);
    }
  };

  return (
    <Screen id="treasure.title" title={t.title} c={c} bg="bg-sun">
      {!done && cur ? (
        <>
          {i === 0 && <p className="sticker bg-paper p-3 font-semibold">{fill(t.intro, c)}</p>}
          <div className="flex gap-1">
            {clues.map((_, k) => <span key={k} className={`h-3 flex-1 rounded-full border-2 border-ink ${k < i ? "bg-accent-fun" : k === i ? "bg-pop" : "bg-paper"}`} />)}
          </div>
          <div key={i} className="sticker anim-pop bg-paper p-5">
            <p className="text-sm font-black">🗺️ Clue {i + 1}/{clues.length}</p>
            <p className="mt-2 text-xl font-bold leading-snug">{fill(cur.riddle, c)}</p>
          </div>
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); check(); }}>
            <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Jawab yahan likho..." aria-label="Jawab"
              className={`w-full rounded-2xl border-[3px] border-ink bg-paper px-4 py-3 text-lg font-bold text-ink outline-none ${wrong ? "anim-shake" : ""}`} key={wrong} />
            <button className="btn-goofy w-full bg-pop text-lg text-paper" type="submit">{fill(t.checkButton, c)}</button>
          </form>
          {wrong > 0 && <p className="text-center font-bold">{fill(t.wrongLine, c)}</p>}
          <div className="flex gap-2">
            {cur.hint && <button className="btn-mini flex-1" onClick={() => setHint(true)}>💡 Hint</button>}
            {wrong >= 3 && <button className="btn-mini flex-1" onClick={() => setVal(cur.answer.split("/")[0] ?? "")}>🙈 Jawab batao</button>}
          </div>
          {hint && <Note>{fill(cur.hint, c)}</Note>}
          <button className="mt-auto text-sm font-bold underline" onClick={onNext}>Treasure hunt skip ⏭</button>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Confetti n={35} />
          <div className="anim-pop text-8xl">💰</div>
          <p className="font-display text-3xl font-black">{fill(t.finalTitle, c)}</p>
          <p className="sticker whitespace-pre-line bg-paper p-5 text-lg font-semibold">{fill(t.finalMessage, c)}</p>
          <NextBtn label={fill(t.nextButton, c)} onClick={onNext} />
        </div>
      )}
    </Screen>
  );
}

/* =================== Truth or dare =================== */
export function TruthDare({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const t = c.truthDare;
  const [card, setCard] = useState<{ kind: "Sach" | "Himmat"; text: string } | null>(null);
  const [count, setCount] = useState(0);
  const draw = (kind: "Sach" | "Himmat") => {
    const list = kind === "Sach" ? t.truths : t.dares;
    setCard({ kind, text: fill(pick(list.filter(Boolean), card?.text) ?? "Aaj chhutti 😎", c) });
    setCount((n) => n + 1);
    sfx("power");
  };
  return (
    <Screen id="truthDare.title" title={t.title} c={c} bg="bg-pop">
      <p className="font-semibold text-paper">{fill(t.hint, c)}</p>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-goofy bg-sun py-6 text-xl" onClick={() => draw("Sach")}>🤔 TRUTH</button>
        <button className="btn-goofy bg-accent-fun py-6 text-xl text-paper" onClick={() => draw("Himmat")}>😈 DARE</button>
      </div>
      <div className="flex min-h-[12rem] items-center justify-center">
        {card ? (
          <div key={count} className="sticker box-flip w-full bg-paper p-6 text-center">
            <p className="text-sm font-black uppercase">{card.kind === "Sach" ? "🤔 Sach" : "😈 Himmat"}</p>
            <p className="mt-3 text-2xl font-black leading-snug">{card.text}</p>
          </div>
        ) : (
          <div className="anim-wobble text-8xl">🎴</div>
        )}
      </div>
      <p className="text-center font-bold text-paper">Cards khule: {count}</p>
      <NextBtn label={fill(t.nextButton, c)} onClick={onNext} tone="bg-sun text-ink" />
    </Screen>
  );
}

/* =================== Dosti pagalpan meter (always 100%) =================== */
export function Meter({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const m = c.meter;
  const seq = useMemo(() => meterSequence(m.steps.length), [m.steps.length]);
  const [step, setStep] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const finished = step >= seq.length - 1;
  const pct = step < 0 ? 0 : seq[step]!;

  const run = () => {
    let k = 0;
    setStep(0);
    sfx("click");
    const tick = () => {
      k++;
      setStep(k);
      sfx(k >= seq.length - 1 ? "win" : "click");
      if (k < seq.length - 1) timer.current = setTimeout(tick, 900);
    };
    timer.current = setTimeout(tick, 900);
  };

  return (
    <Screen id="meter.title" title={m.title} c={c} bg="bg-accent-fun">
      <p className="sticker bg-paper p-3 font-semibold">{fill(m.intro, c)}</p>
      <div className="flex items-center justify-center gap-3 text-center font-display text-xl font-black text-paper">
        <span className="sticker bg-paper px-3 py-2 text-ink">{fill(m.nameA, c)}</span>
        <span className="anim-wobble text-3xl">🤝</span>
        <span className="sticker bg-paper px-3 py-2 text-ink">{fill(m.nameB, c)}</span>
      </div>
      <div className="h-10 w-full overflow-hidden rounded-full border-[3px] border-ink bg-paper">
        <div className="flex h-full items-center justify-end bg-sun pr-2 font-black transition-all duration-700" style={{ width: `${Math.max(8, pct)}%` }}>{pct}%</div>
      </div>
      <div className="min-h-[3rem]">
        {step >= 0 && !finished && <Note key={step}>{fill(m.steps[step] ?? "...", c)}</Note>}
        {finished && <><Confetti /><Note tone="bg-sun">{fill(m.result, c)}</Note></>}
      </div>
      {step < 0 && <button className="btn-goofy w-full bg-pop text-xl text-paper" onClick={run}>{fill(m.button, c)}</button>}
      {finished && <NextBtn label={fill(m.nextButton, c)} onClick={onNext} />}
      {!finished && <button className="mt-auto text-sm font-bold text-paper underline" onClick={onNext}>Skip ⏭</button>}
    </Screen>
  );
}

/* =================== Memory vault (photos unlocked by levels) =================== */
export function Vault({ c, cleared, onNext }: { c: GiftConfig; cleared: number; onNext: () => void }) {
  const v = c.vault;
  const itemCount = Math.max(4, Math.min(8, Math.max(v.photos.length, v.captions.length)));
  const items = Array.from({ length: itemCount }, (_, i) => ({
    p: isPhoto(v.photos[i] ?? "") ? v.photos[i] ?? "" : "",
    cap: v.captions[i] ?? "",
  }));
  const [open, setOpen] = useState<number | null>(null);
  const [nag, setNag] = useState(false);
  const unlocked = (i: number) => i < Math.max(1, cleared);
  return (
    <Screen id="vault.title" title={v.title} c={c}>
      <p className="font-semibold">{fill(v.hint, c)}</p>
      <div className="grid grid-cols-2 gap-3">
        {items.map((it, i) => (
          <button key={i} aria-label={it.cap ? fill(it.cap, c) : `Photo ${i + 1}`} onClick={() => (unlocked(i) ? (setOpen(i), sfx("power")) : (setNag(true), sfx("bad")))}
            className={`sticker relative grid aspect-square place-items-center overflow-hidden ${unlocked(i) ? "bg-sun" : "bg-ink/80"}`}>
            {unlocked(i) ? (it.p ? <img src={it.p} alt={fill(it.cap, c)} className="h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-2 p-3 text-center"><span className="text-4xl">📸</span><span className="text-xs font-bold leading-snug">{fill(v.photoPlaceholder, c)}</span></div>) : <span className="text-5xl">🔒</span>}
            <span className="absolute bottom-1 left-1 rounded-full bg-paper px-2 text-xs font-black">{unlocked(i) ? `🔓 Level ${i + 1}` : `Level ${i + 1}`}</span>
          </button>
        ))}
      </div>
      {nag && <p className="anim-shake text-center font-bold">{fill(v.lockedLine, c)}</p>}
      <NextBtn label={fill(v.nextButton, c)} onClick={onNext} />
      {open !== null && items[open] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-6" onClick={() => setOpen(null)}>
          <div role="dialog" className="sticker anim-pop w-full max-w-sm bg-paper p-4 text-center" onClick={(e) => e.stopPropagation()}>
            {items[open].p ? <img src={items[open].p} alt={fill(items[open].cap, c)} className="max-h-[60dvh] w-full rounded-xl object-contain" /> : <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg bg-sun/50 p-5"><span className="text-6xl" aria-hidden="true">📸</span><p className="font-semibold">{fill(v.photoPlaceholder, c)}</p></div>}
            {items[open].cap && <p className="mt-3 text-lg font-semibold">{fill(items[open].cap, c)}</p>}
            <button className="btn-goofy mt-4 w-full bg-sun" onClick={() => setOpen(null)}>Band karo 🙈</button>
          </div>
        </div>
      )}
    </Screen>
  );
}
