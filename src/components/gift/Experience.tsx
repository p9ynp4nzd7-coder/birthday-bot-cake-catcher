import { useMemo, useState, type CSSProperties } from "react";
import { fill, type GiftConfig } from "@/lib/gift-config";
import { CatchGame } from "./CatchGame";

type Stage = "opening" | "game" | "chaos" | "surprises" | "finale";

export function themeStyle(c: GiftConfig): CSSProperties {
  return {
    ["--pop" as string]: c.theme.pop,
    ["--sun" as string]: c.theme.sun,
    ["--ink" as string]: c.theme.ink,
    ["--paper" as string]: c.theme.paper,
    ["--finale" as string]: c.theme.finale,
    ["--gift-font" as string]: `"${c.theme.font}"`,
    ["--anim" as string]: c.animation === "chill" ? 0.6 : c.animation === "pagal" ? 1.8 : 1,
    fontFamily: `"${c.theme.font}", system-ui, sans-serif`,
  };
}

export function Confetti({ count = 40, items = "🎉🎊✨🎈💖⭐" }: { count?: number; items?: string }) {
  const arr = Array.from(items);
  const bits = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ i, left: Math.random() * 100, delay: Math.random() * 3, dur: 3 + Math.random() * 3, e: arr[i % arr.length] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, items],
  );
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <span key={b.i} className="absolute text-2xl" style={{ left: `${b.left}%`, top: 0, animation: `fall ${b.dur}s linear ${b.delay}s infinite` }}>
          {b.e}
        </span>
      ))}
    </div>
  );
}

export function Experience({ c, startAt = "opening" }: { c: GiftConfig; startAt?: Stage }) {
  const order: Stage[] = ["opening", "game", ...(c.showChaos ? (["chaos"] as Stage[]) : []), ...(c.showSurprises ? (["surprises"] as Stage[]) : []), "finale"];
  const [stage, setStage] = useState<Stage>(startAt);
  const [run, setRun] = useState(0);
  const next = () => {
    const i = order.indexOf(stage);
    setStage(order[Math.min(order.length - 1, i + 1)] ?? "finale");
    window.scrollTo(0, 0);
  };
  const replay = () => {
    setStage("opening");
    setRun((r) => r + 1);
  };

  return (
    <div style={themeStyle(c)} className="mx-auto min-h-dvh max-w-md overflow-x-hidden bg-paper text-ink" key={run}>
      {stage === "opening" && <Opening c={c} onNext={next} />}
      {stage === "game" && <CatchGame c={c} onDone={next} />}
      {stage === "chaos" && <Chaos c={c} onNext={next} />}
      {stage === "surprises" && <Surprises c={c} onNext={next} />}
      {stage === "finale" && <Finale c={c} onReplay={replay} />}
    </div>
  );
}

function Opening({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const [taps, setTaps] = useState(0);
  return (
    <div className="safe-screen flex flex-col items-center justify-center gap-6 bg-paper bg-dots text-center">
      <div className="anim-blink rounded-full bg-ink px-4 py-2 text-sm font-black tracking-wide text-sun">{fill(c.opening.alert, c)}</div>
      <button
        aria-label="Robot"
        className={`anim-float select-none text-8xl ${taps ? "anim-squish" : ""}`}
        key={taps}
        onClick={() => setTaps((t) => t + 1)}
      >
        {taps >= 3 ? "🤖💥" : "🤖"}
      </button>
      {taps > 0 && (
        <p className="anim-pop font-hand text-2xl">
          {taps === 1 ? "Aaw! Mujhe kyun maara? 😭" : taps === 2 ? "Phir se?! Main report karunga 😤" : "Theek hai, main toot gaya. Khush? 🫠"}
        </p>
      )}
      <h1 className="font-display text-4xl font-black leading-tight">{fill(c.opening.title, c)}</h1>
      <p className="sticker anim-pop bg-sun p-4 text-lg font-semibold leading-snug">{fill(c.opening.body, c)}</p>
      <button className="btn-goofy anim-wobble w-full bg-pop text-xl text-paper" onClick={onNext}>
        {fill(c.opening.button, c)}
      </button>
    </div>
  );
}

function Chaos({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const ch = c.chaos;
  const [step, setStep] = useState(0); // complaints
  const [dodge, setDodge] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const doneComplaints = step >= ch.complaints.length;
  const maxDodge = ch.buttonDodges.length;
  const verdict = dodge > maxDodge;

  const press = () => {
    if (dodge < maxDodge) {
      setPos({ x: (Math.random() - 0.5) * 140, y: (Math.random() - 0.5) * 120 });
      setDodge((d) => d + 1);
    } else {
      setPos({ x: 0, y: 0 });
      setDodge((d) => d + 1);
    }
  };

  return (
    <div className="safe-screen flex flex-col items-center justify-center gap-5 bg-pop text-center text-paper">
      <div className="anim-wobble text-8xl">{ch.character}</div>
      <div className="sticker anim-pop bg-paper p-4 text-lg font-semibold text-ink" key={step + "-" + verdict}>
        {verdict ? fill(ch.verdict, c) : step === 0 ? fill(ch.intro, c) : fill(ch.complaints[step - 1] ?? "", c)}
      </div>

      {!doneComplaints && !verdict && (
        <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={() => setStep((s) => s + 1)}>
          {step === 0 ? "Bolo bolo, kya complaint hai? 🙄" : step < ch.complaints.length ? "Aur? 😒" : "Bas?"}
        </button>
      )}

      {doneComplaints && !verdict && (
        <>
          <p className="font-hand text-2xl">{dodge === 0 ? "Ab ye button dabao..." : fill(ch.buttonDodges[dodge - 1] ?? "", c)}</p>
          <button
            className="btn-goofy bg-sun text-lg text-ink transition-transform duration-200"
            style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
            onClick={press}
          >
            {fill(ch.buttonLabel, c)}
          </button>
        </>
      )}

      {verdict && (
        <>
          <div className="anim-pop text-5xl">🔨⚖️</div>
          <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={onNext}>
            {fill(ch.nextButton, c)}
          </button>
        </>
      )}
    </div>
  );
}

function Surprises({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const list = c.surprises.filter((s) => s.visible);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState<string | null>(null);
  const [nag, setNag] = useState(false);
  const opened = Object.keys(open).length;
  const current = list.find((s) => s.id === active);

  return (
    <div className="safe-screen flex flex-col gap-5 bg-paper bg-dots">
      <h2 className="font-display text-3xl font-black leading-tight">{fill(c.surprisesIntro.title, c)}</h2>
      <p className="font-semibold">{fill(c.surprisesIntro.hint, c)}</p>
      <div className="grid grid-cols-2 gap-4">
        {list.map((s, i) => (
          <button
            key={s.id}
            className={`sticker flex aspect-square flex-col items-center justify-center gap-2 p-3 font-bold ${open[s.id] ? "bg-sun" : i % 2 ? "bg-pop text-paper" : "bg-paper"}`}
            onClick={() => {
              setOpen((o) => ({ ...o, [s.id]: true }));
              setActive(s.id);
            }}
          >
            <span className={`text-5xl ${open[s.id] ? "" : "anim-wobble"}`}>{open[s.id] ? "✨" : s.emoji}</span>
            <span>{fill(s.label, c)}</span>
          </button>
        ))}
      </div>
      <p className="text-center font-bold">{opened}/{list.length} khul gaye 👀</p>
      {nag && opened === 0 && <p className="anim-shake text-center font-hand text-2xl">{fill(c.surprisesIntro.lockedHint, c)}</p>}
      <button
        className="btn-goofy mt-auto w-full bg-pop text-lg text-paper"
        onClick={() => (opened === 0 && list.length > 0 && !nag ? setNag(true) : onNext())}
      >
        {fill(c.surprisesIntro.nextButton, c)}
      </button>

      {current && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-6" onClick={() => setActive(null)}>
          <div className="sticker anim-pop w-full max-w-sm bg-paper p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-6xl">{current.emoji}</div>
            <p className="mt-4 text-xl font-semibold leading-snug">{fill(current.message, c)}</p>
            <button className="btn-goofy mt-6 w-full bg-sun text-lg" onClick={() => setActive(null)}>Hehe, band karo 🙈</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Finale({ c, onReplay }: { c: GiftConfig; onReplay: () => void }) {
  const f = c.finale;
  const [last, setLast] = useState(false);
  return (
    <div className="safe-screen relative flex flex-col items-center justify-center gap-6 bg-finale text-center text-paper">
      <Confetti count={last ? 70 : 35} items={last ? "❤️💖💛✨🌸" : "🎉🎊✨🎈🎂⭐"} />
      <p className="anim-pop font-hand text-3xl text-sun">{fill(f.preTitle, c)}</p>
      <div className="anim-float text-8xl">🎂</div>
      <h1 className="anim-pop font-display text-4xl font-black leading-tight">{fill(f.title, c)}</h1>
      <p className="relative z-10 text-lg leading-relaxed">{fill(f.message, c)}</p>
      <p className="font-hand text-3xl text-sun">{fill(f.signoff, c)}</p>
      {!last ? (
        <button className="btn-goofy anim-wobble relative z-10 w-full bg-pop text-xl text-paper" onClick={() => setLast(true)}>
          {fill(f.lastButton, c)}
        </button>
      ) : (
        <div className="sticker anim-pop relative z-10 bg-paper p-5 text-xl font-semibold text-ink">{fill(f.lastMessage, c)}</div>
      )}
      {last && (
        <button className="btn-goofy relative z-10 w-full bg-sun text-lg text-ink" onClick={onReplay}>
          {fill(f.replayButton, c)}
        </button>
      )}
    </div>
  );
}
