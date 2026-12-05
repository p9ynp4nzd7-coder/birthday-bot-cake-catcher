import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { fill, pick, STAGE_ORDER, visibleStages, type GiftConfig, type StageId, type Surprise } from "@/lib/gift-config";
import { Balloons, Quiz, Wheel } from "./Extras";
import { CatchGame } from "./CatchGame";
import { Memory, Stacker, Whack } from "./MiniGames";
import { CakeDecor, Jigsaw, KnowMe, Meter, Scramble, Scratch, Songs, Treasure, TruthDare, Vault, WordSearch } from "./NewGames";
import { BIRTHDAY_SONG, Glyph, Movable, SoundToggle, playNotes, sfx, stopNotes, useTyped } from "./fx";

export type Stage = StageId;

export function themeStyle(c: GiftConfig): CSSProperties {
  return {
    ["--pop" as string]: c.theme.pop,
    ["--sun" as string]: c.theme.sun,
    ["--ink" as string]: c.theme.ink,
    ["--paper" as string]: c.theme.paper,
    ["--finale" as string]: c.theme.finale,
    ["--accent-fun" as string]: c.theme.accent,
    ["--gift-font" as string]: `"${c.theme.font}"`,
    ["--anim" as string]: c.animation === "chill" ? 0.6 : c.animation === "pagal" ? 1.8 : 1,
    fontFamily: `"${c.theme.font}", system-ui, sans-serif`,
    fontSize: `${Math.min(140, Math.max(80, c.theme.textSize || 100))}%`,
    containerType: "inline-size",
  };
}

export function Confetti({ count = 40, items = "🎉🎊✨🎈⭐🥳" }: { count?: number; items?: string }) {
  const arr = Array.from(new Intl.Segmenter().segment(items)).map((s) => s.segment);
  const bits = useMemo(
    () => Array.from({ length: Math.min(150, count) }, (_, i) => ({ i, left: Math.random() * 100, delay: Math.random() * 3, dur: 3 + Math.random() * 3, e: arr[i % arr.length] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, items],
  );
  return (
    <div className="anim-confetti pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <span key={b.i} className="absolute text-2xl" style={{ left: `${b.left}%`, top: 0, animation: `fall ${b.dur}s linear ${b.delay}s infinite` }}>{b.e}</span>
      ))}
    </div>
  );
}

export function Experience({ c, startAt = "opening", editing = false }: { c: GiftConfig; startAt?: Stage; editing?: boolean }) {
  const order: Stage[] = visibleStages(c);
  const [stage, setStage] = useState<Stage>(startAt);
  const levels = order.filter((s) => s !== "opening" && s !== "finale");
  const level = (levels as Stage[]).indexOf(stage);
  const [run, setRun] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const [cleared, setCleared] = useState(0);
  const next = () => {
    if (stage !== "opening") setCleared((n) => n + 1);
    const i = order.indexOf(stage);
    // if current stage was hidden (e.g. editor preview), jump to the next visible one in full order
    const full = STAGE_ORDER;
    const nxt = i >= 0 ? order[i + 1] : full.slice(full.indexOf(stage) + 1).find((s) => order.includes(s));
    setStage(nxt ?? "finale");
    root.current?.scrollIntoView({ block: "start" });
    if (!editing) window.scrollTo(0, 0);
  };
  const replay = () => {
    setStage("opening");
    setCleared(0);
    setRun((r) => r + 1);
    window.scrollTo(0, 0);
  };

  return (
    <div ref={root} data-stage-root style={themeStyle(c)} className="relative mx-auto min-h-dvh max-w-md overflow-x-hidden bg-paper text-ink" key={run}>
      {!editing && <SoundToggle defaultOn={c.soundDefaultOn} />}
      {level >= 0 && (
        <div className="pointer-events-none absolute left-3 top-3 z-[54] rounded-full border-2 border-ink bg-paper px-3 py-1 text-xs font-black text-ink shadow-[2px_3px_0_0_var(--ink)]">
          Level {level + 1}/{levels.length}
        </div>
      )}
      <div key={stage} className="anim-stage">
        {stage === "opening" && <Opening c={c} onNext={next} onSkip={() => setStage("game")} />}
        {stage === "game" && <CatchGame c={c} onDone={next} />}
        {stage === "quiz" && <Quiz c={c} onNext={next} />}
        {stage === "whack" && <Whack c={c} onDone={next} />}
        {stage === "memory" && <Memory c={c} onDone={next} />}
        {stage === "stacker" && <Stacker c={c} onDone={next} />}
        {stage === "chaos" && <Chaos c={c} onNext={next} />}
        {stage === "balloons" && <Balloons c={c} onNext={next} />}
        {stage === "wheel" && <Wheel c={c} onNext={next} />}
        {stage === "surprises" && <Surprises c={c} onNext={next} />}
        {stage === "knowMe" && <KnowMe c={c} onNext={next} />}
        {stage === "songs" && <Songs c={c} onNext={next} />}
        {stage === "jigsaw" && <Jigsaw c={c} onNext={next} />}
        {stage === "wordSearch" && <WordSearch c={c} onNext={next} />}
        {stage === "scramble" && <Scramble c={c} onNext={next} />}
        {stage === "cakeDecor" && <CakeDecor c={c} onNext={next} />}
        {stage === "scratch" && <Scratch c={c} onNext={next} />}
        {stage === "treasure" && <Treasure c={c} onNext={next} />}
        {stage === "truthDare" && <TruthDare c={c} onNext={next} />}
        {stage === "meter" && <Meter c={c} onNext={next} />}
        {stage === "vault" && <Vault c={c} cleared={editing ? 99 : cleared} onNext={next} />}
        {stage === "finale" && <Finale c={c} onReplay={replay} />}
      </div>
    </div>
  );
}

/* ---------------- Robot ---------------- */
type Mood = "ok" | "dizzy" | "angry" | "sad" | "happy";
function Robot({ mood }: { mood: Mood }) {
  const eyes = { ok: ["●", "●"], dizzy: ["@", "@"], angry: ["▼", "▼"], sad: ["T", "T"], happy: ["^", "^"] }[mood];
  const mouth = { ok: "▬", dizzy: "~", angry: "︵", sad: "︵", happy: "◡" }[mood];
  return (
    <div className="relative mx-auto w-32">
      <div className="mx-auto h-5 w-1 bg-ink" />
      <div className="anim-blink absolute left-1/2 top-[-6px] h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-ink bg-destructive" />
      <div className="sticker grid h-24 w-32 place-items-center bg-accent-fun">
        <div className="flex gap-6 font-black text-2xl text-paper">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ink">{eyes[0]}</span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ink">{eyes[1]}</span>
        </div>
        <span className="-mt-3 text-2xl font-black text-ink">{mouth}</span>
      </div>
      <div className="sticker mx-auto mt-1 h-10 w-20 bg-sun" />
    </div>
  );
}

function Opening({ c, onNext, onSkip }: { c: GiftConfig; onNext: () => void; onSkip: () => void }) {
  const o = c.opening;
  const [phase, setPhase] = useState<"error" | "loading" | "ready">("error");
  const [line, setLine] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>("dizzy");
  const [fixes, setFixes] = useState(0);
  const [taps, setTaps] = useState(0);
  const [progress, setProgress] = useState(0);
  const typed = useTyped(fill(o.errorReason, c), o.typingSpeed);

  useEffect(() => {
    if (phase !== "loading") return;
    const total = Math.max(300, o.loadingMs);
    const t0 = performance.now();
    const t = setInterval(() => {
      const p = Math.min(100, ((performance.now() - t0) / total) * 100);
      setProgress(p);
      if (p >= 100) {
        clearInterval(t);
        setPhase("ready");
      }
    }, 50);
    return () => clearInterval(t);
  }, [phase, o.loadingMs]);

  const tapRobot = () => {
    setTaps((t) => t + 1);
    setLine((l) => pick(o.robotLines, l ?? undefined) ?? "Beep");
    setMood(pick<Mood>(["angry", "sad", "dizzy", "ok"]) ?? "ok");
    sfx("click");
  };
  const fix = () => {
    sfx("click");
    const reply = o.fixReplies[fixes];
    if (reply !== undefined) {
      setLine(fill(reply, c));
      setMood(fixes === o.fixReplies.length - 1 ? "sad" : "ok");
      setFixes((f) => f + 1);
    } else setPhase("loading");
  };

  return (
    <div className="safe-screen relative flex flex-col items-center justify-center gap-5 bg-paper bg-dots pt-16 text-center">
      <span className="anim-float pointer-events-none absolute left-4 top-16 text-3xl">🎈</span>
      <span className="anim-wobble pointer-events-none absolute bottom-10 right-6 text-3xl">⭐</span>
      <Countdown c={c} />
      {phase !== "ready" && (
        <button className="absolute left-3 top-3 rounded-full border-2 border-ink bg-paper px-3 py-1 text-sm font-bold" onClick={onSkip}>{fill(o.skipButton, c)}</button>
      )}

      {phase === "error" && (
        <>
          <div className="anim-blink rounded-full bg-ink px-4 py-2 text-sm font-black tracking-wide text-sun">{fill(o.alert, c)}</div>
          <Movable id="opening.robot" c={c}>
            <button aria-label="Robot ko tap karo" className={`select-none ${taps ? "anim-squish" : "anim-float"}`} key={taps} onClick={tapRobot}>
              <Robot mood={mood} />
            </button>
          </Movable>
          <div className="min-h-[3rem]">{line && <p key={line} className="anim-pop sticker bg-sun px-3 py-2 font-bold">🤖 {line}</p>}</div>
          <Movable id="opening.error" c={c} className="w-full">
            <div className="sticker w-full overflow-hidden bg-paper text-left">
              <div className="flex items-center gap-2 bg-pop px-3 py-1.5 text-sm font-bold text-paper">
                <span className="h-3 w-3 rounded-full bg-destructive" /><span className="h-3 w-3 rounded-full bg-sun" /><span className="ml-1">birthday.exe (fake error 😜)</span>
              </div>
              <div className="p-4">
                <p className="font-display text-xl font-black">{fill(o.errorTitle, c)}</p>
                <p className="mt-1 min-h-[4.5rem] font-mono text-sm">{typed.shown}{!typed.done && <span className="anim-blink">▌</span>}</p>
              </div>
            </div>
          </Movable>
          <Movable id="opening.buttons" c={c} className="w-full">
            <div className="flex w-full flex-col gap-3">
              <button className="btn-goofy w-full bg-sun text-lg" onClick={fix}>{fixes >= o.fixReplies.length ? "Theek hai, aage chalo 😮‍💨" : fill(o.fixButton, c)}</button>
              <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setPhase("loading")}>{fill(o.ignoreButton, c)}</button>
            </div>
          </Movable>
        </>
      )}

      {phase === "loading" && (
        <div className="flex w-full flex-col items-center gap-5">
          <Robot mood="happy" />
          <p className="font-bold">{fill(o.loadingText, c)}</p>
          <div className="h-6 w-full overflow-hidden rounded-full border-[3px] border-ink bg-paper">
            <div className="h-full bg-accent-fun" style={{ width: `${progress}%` }} />
          </div>
          <p className="font-black">{Math.round(progress)}%</p>
        </div>
      )}

      {phase === "ready" && (
        <>
          <Robot mood="happy" />
          <Movable id="opening.heading" c={c}>
            <h1 className="anim-pop font-display text-4xl font-black leading-tight">{fill(o.title, c)}</h1>
          </Movable>
          <p className="sticker anim-pop bg-sun p-4 text-lg font-semibold leading-snug">{fill(o.body, c)}</p>
          <button className="btn-goofy anim-wobble w-full bg-pop text-xl text-paper" onClick={onNext}>{fill(o.button, c)}</button>
        </>
      )}
    </div>
  );
}

/* ---------------- Frog ---------------- */
function Chaos({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const ch = c.chaos;
  const [phase, setPhase] = useState<"talk" | "boss" | "button" | "verdict">("talk");
  const [bubble, setBubble] = useState(fill(ch.intro, c));
  const [count, setCount] = useState(0);
  const [taps, setTaps] = useState(0);
  const [face, setFace] = useState("😤");
  const [achv, setAchv] = useState<string | null>(null);

  const nextComplaint = () => {
    const line = ch.complaints[count];
    sfx("click");
    if (line !== undefined) {
      setBubble(fill(line, c));
      setCount((n) => n + 1);
      setFace(pick(["😤", "😭", "🙄", "😒"]) ?? "😤");
    } else setPhase(ch.bossEnabled ? "boss" : "button");
  };
  const tapFrog = () => {
    const n = taps + 1;
    setTaps(n);
    sfx("click");
    if (ch.rareLines.length && Math.random() * 100 < ch.rareChance) {
      const r = pick(ch.rareLines) ?? "";
      setBubble(fill(r, c));
      setAchv("🏅 Rare dialogue mila!");
      return;
    }
    if (n === 10) setAchv("🏅 Hidden achievement: Billi ko 10 baar chheda");
    setBubble(fill(pick(ch.tapReactions, bubble) ?? "Meow", c));
    setFace(n > 6 ? "🤬" : n > 3 ? "😠" : "😳");
  };

  return (
    <div className="safe-screen flex flex-col items-center gap-4 bg-pop pt-16 text-center text-paper">
      <p className="font-display text-2xl font-black">{fill(ch.title, c)}</p>
      <span className="sticker bg-paper px-3 py-1 text-sm font-bold text-ink">📝 Complaints: {count}/{ch.complaints.length}</span>
      {phase !== "boss" && (
        <>
          <Movable id="chaos.frog" c={c}>
            <button aria-label="Billi ko tap karo" key={taps} className={`relative select-none text-8xl ${taps ? "anim-squish" : "anim-wobble"}`} onClick={tapFrog}>
              <Glyph e={ch.character} className="h-[1.6em]" />
              <span className="absolute -right-4 -top-2 text-4xl">{face}</span>
            </button>
          </Movable>
          <Movable id="chaos.bubble" c={c} className="w-full">
            <div className="sticker anim-pop w-full bg-paper p-4 text-lg font-semibold text-ink" key={bubble}>{phase === "verdict" ? fill(ch.verdict, c) : bubble}</div>
          </Movable>
          {achv && <p key={achv} className="anim-pop rounded-full bg-sun px-3 py-1 text-sm font-bold text-ink">{achv}</p>}
        </>
      )}

      {phase === "talk" && (
        <div className="flex w-full flex-col gap-3">
          <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={nextComplaint}>
            {count === 0 ? "Bolo bolo, kya complaint hai? 🙄" : count < ch.complaints.length ? "Aur? 😒" : "Bas? Ab kya? 😅"}
          </button>
          <button className="text-sm font-bold underline" onClick={() => setPhase(ch.bossEnabled ? "boss" : "button")}>Complaints skip karo ⏭</button>
        </div>
      )}
      {phase === "boss" && <FrogBoss c={c} onDone={(msg) => { setBubble(msg); setPhase("button"); }} />}
      {phase === "button" && <Runaway c={c} onCaught={() => setPhase("verdict")} />}
      {phase === "verdict" && (
        <>
          <div className="anim-pop text-5xl">🔨⚖️</div>
          <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={onNext}>{fill(ch.nextButton, c)}</button>
        </>
      )}
    </div>
  );
}

function FrogBoss({ c, onDone }: { c: GiftConfig; onDone: (msg: string) => void }) {
  const ch = c.chaos;
  const goal = Math.max(1, ch.bossTaps);
  const [hp, setHp] = useState(goal);
  const [left, setLeft] = useState(Math.max(1, ch.bossSeconds));
  const [started, setStarted] = useState(false);
  const done = useRef(false);
  const finish = (m: string) => {
    if (done.current) return;
    done.current = true;
    onDone(m);
  };
  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [started]);
  useEffect(() => {
    if (started && left <= 0) finish(fill(ch.bossLose, c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, started]);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="sticker bg-paper p-3 font-bold text-ink">{fill(ch.bossTitle, c)}</p>
      <div className="h-5 w-full overflow-hidden rounded-full border-[3px] border-ink bg-paper">
        <div className="h-full bg-destructive transition-all" style={{ width: `${(hp / goal) * 100}%` }} />
      </div>
      <p className="font-black">{started ? `⏱ ${left}s · Gussa: ${hp}` : `${goal} taps, ${ch.bossSeconds} second`}</p>
      <button
        aria-label="Boss billi ko tap karo"
        className="anim-wobble select-none text-[7rem] active:scale-90"
        onClick={() => {
          if (!started) setStarted(true);
          sfx("good");
          const n = hp - 1;
          setHp(n);
          if (n <= 0) finish(fill(ch.bossWin, c));
        }}
      >
        <Glyph e={c.chaos.character} className="h-[1.3em]" />
        <span className="text-5xl">{hp > goal / 2 ? "🤬" : hp > 0 ? "😠" : "😌"}</span>
      </button>
      <button className="text-sm font-bold underline" onClick={() => finish("Boss fight skip? Theek hai, darpok 😏")}>Boss skip karo ⏭</button>
    </div>
  );
}

function Runaway({ c, onCaught }: { c: GiftConfig; onCaught: () => void }) {
  const ch = c.chaos;
  const max = Math.max(0, ch.buttonAttempts);
  const [tries, setTries] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [caught, setCaught] = useState(false);
  const catchable = tries >= max;
  const dodge = () => {
    if (catchable || caught) return;
    let nx = 50, ny = 50;
    for (let i = 0; i < 6; i++) {
      nx = 32 + Math.random() * 36;
      ny = 15 + Math.random() * 70;
      if (Math.hypot(nx - pos.x, ny - pos.y) > 25) break;
    }
    setPos({ x: nx, y: ny });
    setTries((t) => t + 1);
    sfx("click");
  };
  const grab = () => {
    setCaught(true);
    sfx("win");
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="font-hand text-2xl">{caught ? fill(ch.buttonCaught, c) : tries === 0 ? "Ab ye button dabao..." : fill(ch.buttonDodges[(tries - 1) % Math.max(1, ch.buttonDodges.length)] ?? "", c)}</p>
      <p className="text-sm font-bold">Failed attempts: {tries}</p>
      <Movable id="chaos.runaway" c={c} className="w-full">
        <div className="relative h-56 w-full rounded-3xl border-[3px] border-dashed border-paper/60">
          {!caught ? (
            <button
              className="btn-goofy absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-sun text-base text-ink transition-all duration-200"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onPointerEnter={(e) => e.pointerType === "mouse" && dodge()}
              onPointerDown={(e) => {
                if (!catchable) {
                  e.preventDefault();
                  dodge();
                }
              }}
              onClick={() => catchable && grab()}
            >
              {catchable ? "Okay okay, dabao 😮‍💨" : fill(ch.buttonLabel, c)}
            </button>
          ) : (
            <div className="grid h-full place-items-center text-6xl">🥟🎉</div>
          )}
        </div>
      </Movable>
      {caught ? (
        <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={onCaught}>Faisla sunao ⚖️</button>
      ) : (
        <button className="text-sm font-bold underline" onClick={grab}>{fill(ch.easyButtonLabel, c)}</button>
      )}
    </div>
  );
}

/* ---------------- Boxes ---------------- */
function Surprises({ c, onNext }: { c: GiftConfig; onNext: () => void }) {
  const list = c.surprises.filter((s) => s.visible);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [opening, setOpening] = useState<string | null>(null);
  const [active, setActive] = useState<Surprise | null>(null);
  const [nag, setNag] = useState(false);
  const [flowersOpen, setFlowersOpen] = useState(false);
  const opened = list.filter((s) => open[s.id]).length;
  const all = list.length > 0 && opened === list.length;

  const tap = (s: Surprise) => {
    if (opening) return; // block duplicate reveals mid-animation
    if (open[s.id]) return setActive(s);
    setOpening(s.id);
    sfx("power");
    setTimeout(() => {
      setOpen((o) => ({ ...o, [s.id]: true }));
      setOpening(null);
      setActive(s);
    }, 550);
  };

  return (
    <div className="safe-screen flex flex-col gap-4 bg-paper bg-dots pt-16">
      <Movable id="surprises.title" c={c}><h2 className="font-display text-3xl font-black leading-tight">{fill(c.surprisesIntro.title, c)}</h2></Movable>
      <p className="font-semibold">{fill(c.surprisesIntro.hint, c)}</p>
      <Movable id="surprises.grid" c={c}>
        <div className="grid grid-cols-2 gap-4">
          {list.map((s, i) => (
            <button
              key={s.id}
              disabled={!!opening && opening !== s.id}
              className={`sticker flex aspect-square flex-col items-center justify-center gap-2 p-3 font-bold transition-transform active:scale-95 disabled:opacity-60 ${open[s.id] ? "bg-sun" : i % 3 === 0 ? "bg-pop text-paper" : i % 3 === 1 ? "bg-accent-fun text-paper" : "bg-paper"}`}
              onClick={() => tap(s)}
            >
              <span className={`text-5xl ${opening === s.id ? `box-${s.anim ?? "pop"}` : open[s.id] ? "" : "anim-wobble"}`}>{open[s.id] ? "✅" : s.emoji}</span>
              <span>{fill(s.label, c)}</span>
            </button>
          ))}
        </div>
      </Movable>
      <div className="w-full space-y-3">
        <button className="btn-mini w-full bg-accent-fun text-paper" aria-expanded={flowersOpen} onClick={() => setFlowersOpen((value) => !value)} type="button">
          {fill(flowersOpen ? c.surprisesIntro.flowerCloseButton : c.surprisesIntro.flowerButton, c)}
        </button>
        {flowersOpen && (
          <div className="anim-pop w-full space-y-3">
            <p className="text-center font-display text-xl font-black">{fill(c.surprisesIntro.flowerTitle, c)}</p>
            <div className="flex justify-center gap-2 text-4xl" aria-hidden="true">🌼 🌻 🪻 🌷</div>
            <div className="grid grid-cols-2 gap-2">
              {c.surprisesIntro.flowerMessages.slice(0, 4).map((message, index) => (
                <p key={`${index}-${message}`} className="anim-float sticker flex min-h-20 items-center justify-center bg-sun p-3 text-center text-sm font-bold leading-snug" style={{ animationDelay: `${index * 0.18}s` }}>
                  {fill(message, c)}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="text-center font-bold">{opened}/{list.length} khul gaye 👀</p>
      {all && <p className="anim-pop sticker bg-accent-fun p-3 text-center font-bold text-paper">{fill(c.surprisesIntro.allOpened, c)}</p>}
      {all && <Confetti count={30} />}
      {nag && opened === 0 && <p className="anim-shake text-center font-hand text-2xl">{fill(c.surprisesIntro.lockedHint, c)}</p>}
      <button className="btn-goofy mt-auto w-full bg-pop text-lg text-paper" onClick={() => (opened === 0 && list.length > 0 && !nag ? setNag(true) : onNext())}>
        {nag && opened === 0 ? "Nahi, seedha aage chalo ➡️" : fill(c.surprisesIntro.nextButton, c)}
      </button>

      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-6" onClick={() => setActive(null)}>
          <div role="dialog" className="sticker anim-pop w-full max-w-sm bg-paper p-6 text-center text-ink" onClick={(e) => e.stopPropagation()}>
            <div className="text-6xl">{active.emoji}</div>
            <p className="mt-4 text-xl font-semibold leading-snug">{fill(active.message, c)}</p>
            {active.reward && <p className="mt-3 rounded-full bg-sun px-3 py-1 font-bold">🏅 {fill(active.reward, c)}</p>}
            <button className="btn-goofy mt-6 w-full bg-sun text-lg" onClick={() => setActive(null)}>Hehe, band karo 🙈</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Finale ---------------- */
function Finale({ c, onReplay }: { c: GiftConfig; onReplay: () => void }) {
  const f = c.finale;
  const candles = Math.min(10, Math.max(0, f.candles));
  const [out, setOut] = useState<boolean[]>(() => Array(candles).fill(false));
  const [joke, setJoke] = useState<string | null>(null);
  const [secret, setSecret] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [burst, setBurst] = useState(0);
  const achv = useMemo(() => pick(f.achievements), [f.achievements]);
  const allOut = candles > 0 && out.every(Boolean);
  useEffect(() => sfx("win"), []);

  return (
    <div className="safe-screen relative flex flex-col items-center justify-center gap-5 overflow-hidden bg-finale pt-16 text-center text-paper">
      <Confetti key={burst} count={c.particles + (allOut ? 30 : 0)} />
      <Movable id="finale.balloons" c={c} className="pointer-events-none absolute left-2 top-14">
        <div className="flex gap-1 text-4xl"><span className="anim-float">🎈</span><span className="anim-float [animation-delay:.6s]">🎈</span></div>
      </Movable>
      <Movable id="finale.stars" c={c} className="pointer-events-none absolute right-3 top-24">
        <div className="anim-wobble text-3xl">⭐✨</div>
      </Movable>
      <p className="anim-pop relative z-10 font-hand text-3xl text-sun">{fill(f.preTitle, c)}</p>
      <Movable id="finale.heading" c={c}>
        <h1 className="anim-pop font-display text-4xl font-black leading-tight">{fill(f.title, c)}</h1>
      </Movable>

      <Movable id="finale.cake" c={c}>
        <div className="flex flex-col items-center">
          <div className="flex gap-2">
            {out.map((o, i) => (
              <button
                key={i}
                aria-label={`Candle ${i + 1} bujhao`}
                className="flex flex-col items-center"
                onClick={() => {
                  if (o) return;
                  sfx("click");
                  setOut((a) => {
                    const n = a.map((v, j) => (j === i ? true : v));
                    if (n.every(Boolean)) setBurst((b) => b + 1);
                    return n;
                  });
                }}
              >
                <span className={`text-xl ${o ? "opacity-0" : "anim-blink"}`}>🔥</span>
                <span className="h-7 w-2 rounded bg-sun" />
              </button>
            ))}
          </div>
          <div className="anim-float text-8xl leading-none">🎂</div>
        </div>
      </Movable>
      {candles > 0 && <p className="relative z-10 font-bold text-sun">{allOut ? fill(f.candlesDone, c) : fill(f.candleHint, c)}</p>}

      <p className="relative z-10 whitespace-pre-line text-left text-lg leading-relaxed">{fill(f.message, c)}</p>
      <p className="relative z-10 font-hand text-3xl text-sun">{fill(f.signoff, c)}</p>
      {achv && <p className="sticker relative z-10 bg-sun px-3 py-2 font-bold text-ink">{fill(achv, c)}</p>}

      <Movable id="finale.buttons" c={c} className="relative z-10 w-full">
        <div className="flex w-full flex-col gap-3">
          {joke && <div key={joke} className="sticker anim-pop bg-paper p-4 text-lg font-semibold text-ink">{fill(joke, c)}</div>}
          {f.letterBody.trim() && (
            <div className="w-full space-y-3">
              <button className="btn-goofy w-full bg-paper text-lg text-ink" aria-expanded={letterOpen} onClick={() => setLetterOpen((value) => !value)} type="button">
                {fill(letterOpen ? f.letterCloseButton : f.letterButton, c)}
              </button>
              {letterOpen && (
                <div className="anim-pop sticker bg-paper p-4 text-ink">
                  <div className="envelope-open mx-auto mb-3 grid h-16 w-20 place-items-center rounded-lg bg-sun text-4xl" aria-hidden="true">📨</div>
                  <p className="font-display text-xl font-black">{fill(f.letterTitle, c)}</p>
                  <p className="mt-2 whitespace-pre-line text-left font-semibold leading-relaxed">{fill(f.letterBody, c)}</p>
                </div>
              )}
            </div>
          )}
          <div className="sticker w-full bg-paper p-3 text-ink">
            <p className="mb-2 font-black">{fill(f.reactionVideoLabel, c)}</p>
            {f.reactionVideo ? (
              <video controls playsInline preload="metadata" src={f.reactionVideo} className="mx-auto aspect-[9/16] max-h-80 w-auto max-w-full rounded-xl border-[3px] border-ink bg-paper object-contain" />
            ) : (
              <div className="mx-auto flex aspect-[9/16] max-h-80 w-full max-w-[13rem] flex-col items-center justify-center gap-3 rounded-xl border-[3px] border-dashed border-ink bg-sun/50 p-4">
                <span className="text-5xl" aria-hidden="true">▶️</span>
                <p className="text-sm font-bold leading-snug">{fill(f.reactionVideoPlaceholder, c)}</p>
              </div>
            )}
          </div>
          {f.jokes.length > 0 && (
            <button className="btn-goofy w-full bg-accent-fun text-xl text-paper" onClick={() => { setJoke((j) => pick(f.jokes, j ?? undefined) ?? null); setBurst((b) => b + 1); sfx("power"); }}>
              {fill(f.jokeButton, c)}
            </button>
          )}
          {f.secretMessage.trim() && (
            secret ? <div className="sticker anim-pop bg-sun p-4 font-semibold text-ink">{fill(f.secretMessage, c)}</div>
              : <button className="btn-goofy w-full bg-paper text-lg text-ink" onClick={() => setSecret(true)}>{fill(f.secretButton, c)}</button>
          )}
          <button className="btn-goofy w-full bg-paper text-lg text-ink" onClick={() => { playNotes(BIRTHDAY_SONG, 420); setBurst((b) => b + 1); }}>{fill(f.songButton, c)}</button>
          <button className="btn-goofy w-full bg-sun text-lg text-ink" onClick={() => { stopNotes(); onReplay(); }}>{fill(f.replayButton, c)}</button>
        </div>
      </Movable>
    </div>
  );
}

/* ---------------- Countdown (first page) ---------------- */
function Countdown({ c }: { c: GiftConfig }) {
  const date = c.opening.countdownDate;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setLeft(null);
    const target = new Date(`${date}T00:00:00`).getTime();
    const tick = () => setLeft(target - Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [date]);
  if (left === null) return null;
  const s = Math.max(0, Math.floor(left / 1000));
  const parts = [[Math.floor(s / 86400), "din"], [Math.floor((s % 86400) / 3600), "ghante"], [Math.floor((s % 3600) / 60), "min"], [s % 60, "sec"]] as const;
  return (
    <Movable id="opening.countdown" c={c} className="w-full">
      <div className="sticker w-full bg-accent-fun p-3 text-paper">
        {left > 0 ? (
          <>
            <p className="text-sm font-black">{fill(c.opening.countdownText, c)}</p>
            <div className="mt-1 flex justify-center gap-2">
              {parts.map(([n, l]) => (
                <span key={l} className="min-w-[3.5rem] rounded-xl border-2 border-ink bg-paper px-2 py-1 text-ink">
                  <span className="block font-display text-2xl font-black leading-none">{n}</span>
                  <span className="text-xs font-bold">{l}</span>
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="anim-pop font-black">{fill(c.opening.countdownDone, c)}</p>
        )}
      </div>
    </Movable>
  );
}
