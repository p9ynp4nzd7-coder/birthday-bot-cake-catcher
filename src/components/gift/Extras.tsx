import { useMemo, useState } from "react";
import { fill, pick, type GiftConfig } from "@/lib/gift-config";
import { Movable, sfx } from "./fx";

const Confetti = ({ n }: { n: number }) => (
  <div className="anim-confetti pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className="absolute text-2xl" style={{ left: `${(i * 37) % 100}%`, top: 0, animation: `fall ${3 + (i % 3)}s linear ${(i % 7) * 0.3}s infinite` }}>
        {["🎉", "🎊", "✨", "⭐"][i % 4]}
      </span>
    ))}
  </div>
);

/* ---------------- Quiz ---------------- */
export function Quiz({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const q = c.quiz;
  const questions = useMemo(
    () => q.questions.map((line) => line.split("|").map((x) => x.trim())).filter((p) => p.length >= 3 && p[0]),
    [q.questions],
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [reaction, setReaction] = useState("");
  const done = i >= questions.length;
  const cur = questions[i];

  const answer = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    setReaction(fill(pick(q.reactions, reaction) ?? "✅", c));
    sfx("good");
  };
  const nextQ = () => {
    setPicked(null);
    setI((x) => x + 1);
  };

  return (
    <div className="safe-screen flex flex-col gap-4 bg-accent-fun bg-dots pt-16 text-ink">
      <Movable id="quiz.title" c={c}><h2 className="font-display text-3xl font-black leading-tight text-paper">{fill(q.title, c)}</h2></Movable>
      {!done && cur ? (
        <>
          {i === 0 && picked === null && <p className="sticker bg-paper p-3 font-semibold">{fill(q.intro, c)}</p>}
          <div className="flex items-center justify-between font-bold text-paper">
            <span>Sawaal {i + 1}/{questions.length}</span>
            <button className="btn-mini text-ink" onClick={onNext}>⏭ Skip</button>
          </div>
          <div key={i} className="sticker anim-pop bg-sun p-4 text-xl font-black">{fill(cur[0]!, c)}</div>
          <div className="grid gap-3">
            {cur.slice(1).map((opt, k) => (
              <button
                key={k}
                disabled={picked !== null && picked !== k}
                className={`btn-goofy text-left text-lg ${picked === k ? "bg-pop text-paper" : "bg-paper"}`}
                onClick={() => answer(k)}
              >
                {String.fromCharCode(65 + k)}. {fill(opt, c)} {picked === k && "✅"}
              </button>
            ))}
          </div>
          {picked !== null && (
            <>
              <p key={reaction} className="anim-pop sticker bg-paper p-3 text-center font-bold">{reaction}</p>
              <button className="btn-goofy w-full bg-ink text-lg text-paper" onClick={nextQ}>{i + 1 < questions.length ? "Agla sawaal ➡️" : "Result dikhao 📜"}</button>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Confetti n={25} />
          <div className="anim-pop text-8xl">🎓</div>
          <p className="font-display text-2xl font-black text-paper">{fill(q.resultTitle, c).replaceAll("{score}", String(questions.length)).replaceAll("{total}", String(questions.length))}</p>
          <p className="sticker bg-paper p-4 font-semibold">{fill(q.resultBody, c)}</p>
          <button className="btn-goofy w-full bg-sun text-lg" onClick={onNext}>{fill(q.nextButton, c)}</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Balloon pop ---------------- */
const COLORS = ["var(--pop)", "var(--sun)", "var(--accent-fun, #14b8a6)", "var(--finale)"];

export function Balloons({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const b = c.balloons;
  const count = Math.min(16, Math.max(1, b.count));
  const layout = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ i, bomb: Math.random() * 100 < b.bombChance, color: COLORS[i % COLORS.length]!, delay: (i % 4) * 0.4 })),
    [count, b.bombChance],
  );
  const [popped, setPopped] = useState<Record<number, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [boom, setBoom] = useState(0);
  const total = Object.keys(popped).length;
  const all = total >= count;

  const pop = (i: number, bomb: boolean) => {
    if (popped[i]) return;
    setPopped((p) => ({ ...p, [i]: true }));
    if (bomb) {
      setMsg(fill(b.bombLine, c));
      setBoom((x) => x + 1);
      sfx("bad");
      navigator.vibrate?.(80);
    } else {
      setMsg(fill(b.messages[i % Math.max(1, b.messages.length)] ?? "Pop!", c));
      sfx("good");
    }
  };

  return (
    <div className="safe-screen flex flex-col gap-4 bg-paper bg-dots pt-16">
      <Movable id="balloons.title" c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(b.title, c)}</h2></Movable>
      <p className="font-semibold">{fill(b.hint, c)}</p>
      <Movable id="balloons.field" c={c}>
        <div key={boom} className={`sticker grid grid-cols-3 gap-3 bg-sun/40 p-4 ${boom ? "anim-shake" : ""}`}>
          {layout.map((l) => (
            <button
              key={l.i}
              aria-label={`Balloon ${l.i + 1} phodo`}
              disabled={!!popped[l.i]}
              onClick={() => pop(l.i, l.bomb)}
              className="relative flex h-24 items-start justify-center"
            >
              {popped[l.i] ? (
                <span className="anim-pop text-4xl">{l.bomb ? "💥" : "✨"}</span>
              ) : (
                <span className="anim-float flex flex-col items-center" style={{ animationDelay: `${l.delay}s` }}>
                  <span className="block h-16 w-14 rounded-[50%] border-[3px] border-ink shadow-[inset_-6px_-6px_0_rgba(0,0,0,.15)]" style={{ background: l.color }} />
                  <span className="block h-5 w-0.5 bg-ink" />
                </span>
              )}
            </button>
          ))}
        </div>
      </Movable>
      <p className="text-center font-bold">{total}/{count} phoot gaye 🎈</p>
      <div className="min-h-[3.5rem]">{msg && <p key={msg + total} className="anim-pop sticker bg-paper p-3 text-center font-bold">{msg}</p>}</div>
      {all && <p className="anim-pop sticker bg-accent-fun p-3 text-center font-bold text-paper">{fill(b.doneLine, c)}</p>}
      {all && <Confetti n={30} />}
      <button className="btn-goofy mt-auto w-full bg-pop text-lg text-paper" onClick={onNext}>{all ? fill(b.nextButton, c) : "Bas, aage chalo ⏭"}</button>
    </div>
  );
}

/* ---------------- Wheel of fortune ---------------- */
export function Wheel({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const w = c.wheel;
  const prizes = w.prizes.filter((p) => p.trim()).length ? w.prizes.filter((p) => p.trim()) : ["🎂"];
  const n = prizes.length;
  const seg = 360 / n;
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<string[]>([]);
  const spinsLeft = Math.max(1, w.maxSpins) - won.length;

  const spin = () => {
    if (spinning || spinsLeft <= 0) return;
    const idx = Math.floor(Math.random() * n);
    // pointer is at top; rotate so segment idx's centre lands at 0deg
    const target = 360 - (idx * seg + seg / 2);
    const base = Math.ceil(rot / 360) * 360;
    setRot(base + 360 * 5 + target);
    setSpinning(true);
    sfx("click");
    setTimeout(() => {
      setSpinning(false);
      setWon((x) => [...x, prizes[idx]!]);
      sfx("win");
    }, 3200);
  };

  const grad = prizes.map((_, i) => `${COLORS[i % COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(", ");

  return (
    <div className="safe-screen flex flex-col items-center gap-4 bg-finale pt-16 text-center text-paper">
      <Movable id="wheel.title" c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(w.title, c)}</h2></Movable>
      <p className="font-semibold">{fill(w.hint, c)}</p>
      <Movable id="wheel.wheel" c={c}>
        <div className="relative mx-auto h-72 w-72">
          <span className="absolute left-1/2 top-[-10px] z-10 -translate-x-1/2 text-4xl drop-shadow">🔻</span>
          <div
            className="h-full w-full rounded-full border-[5px] border-ink shadow-[4px_6px_0_0_var(--ink)]"
            style={{ background: `conic-gradient(${grad})`, transform: `rotate(${rot}deg)`, transition: spinning ? "transform 3.2s cubic-bezier(.15,.85,.25,1)" : "none" }}
          >
            {prizes.map((p, i) => (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 origin-left whitespace-nowrap text-2xl"
                style={{ transform: `rotate(${i * seg + seg / 2 - 90}deg) translateX(70px)` }}
              >
                {Array.from(new Intl.Segmenter().segment(p)).map((s) => s.segment).filter((s) => /\p{Extended_Pictographic}/u.test(s)).slice(-1)[0] ?? "🎁"}
              </span>
            ))}
            <span className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[4px] border-ink bg-paper text-2xl">🎂</span>
          </div>
        </div>
      </Movable>
      <div className="min-h-[3.5rem] w-full">
        {won.length > 0 && !spinning && <p key={won.length} className="anim-pop sticker bg-sun p-3 text-lg font-black text-ink">🎉 Tumne jeeta: {fill(won[won.length - 1]!, c)}</p>}
      </div>
      {spinsLeft > 0 ? (
        <button className="btn-goofy w-full bg-sun text-xl text-ink" disabled={spinning} onClick={spin}>
          {spinning ? "Ghoom raha hai... 🌀" : `${fill(w.spinButton, c)} (${spinsLeft} left)`}
        </button>
      ) : (
        <p className="font-bold text-sun">{fill(w.outOfSpins, c)}</p>
      )}
      {won.length > 0 && (
        <ul className="sticker w-full bg-paper p-3 text-left text-sm font-semibold text-ink">
          <li className="font-black">🏆 Tumhare inaam:</li>
          {won.map((p, i) => <li key={i}>• {fill(p, c)}</li>)}
        </ul>
      )}
      <button className="btn-goofy w-full bg-pop text-lg text-paper" disabled={spinning} onClick={onNext}>{fill(w.nextButton, c)}</button>
    </div>
  );
}
