import { useState } from "react";
import { fill, type GiftConfig } from "@/lib/gift-config";

type PreludeProps = { c: GiftConfig; onComplete: () => void; embedded?: boolean };
type Scene = "welcome" | "balloons" | "cake" | "bouquet" | "memories" | "letter" | "final";

const BALLOONS = [0, 1, 2, 3] as const;
const FLOWER_EMOJIS = ["🌼", "🌻", "🪻", "🌷"] as const;

export function Prelude({ c, onComplete, embedded = false }: PreludeProps) {
  const p = c.prelude;
  const [scene, setScene] = useState<Scene>("welcome");
  const [noPressed, setNoPressed] = useState(false);
  const [popped, setPopped] = useState<boolean[]>([false, false, false, false]);
  const [candleOut, setCandleOut] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const allPopped = popped.every(Boolean);

  const surfaceClass = embedded
    ? "absolute inset-0 z-30 h-full min-h-0"
    : "fixed inset-0 z-[80] h-dvh min-h-dvh";

  return (
    <div className={`${surfaceClass} flex justify-center overflow-hidden bg-ink/30`}>
      <main className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-paper bg-dots text-ink shadow-xl">
        <button
          className="btn-mini absolute right-4 top-4 z-20 bg-paper"
          onClick={onComplete}
          type="button"
        >
          {fill(p.skipButton, c)}
        </button>

        <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-5 px-5 pb-8 pt-16 text-center">
          {scene === "welcome" && (
            <section key="welcome" className="anim-stage flex w-full flex-col items-center gap-5">
              <div className="flex items-end justify-center gap-3 text-6xl" aria-hidden="true">
                <span className="anim-float">🧸</span>
                <span className="anim-wobble text-7xl">🎂</span>
                <span className="anim-float [animation-delay:.5s]">🧸</span>
              </div>
              <p className="rounded-full border-2 border-ink bg-sun px-3 py-1 text-sm font-black">🎈 BIRTHDAY WELCOME PROTOCOL 🎈</p>
              <h1 className="font-display text-4xl font-black leading-tight">{fill(p.title, c)}</h1>
              <p className="sticker bg-paper p-4 text-lg font-semibold leading-snug">{fill(p.intro, c)}</p>
              <p className="text-lg font-black">{fill(p.question, c)}</p>
              {noPressed && <p className="anim-pop sticker bg-sun p-3 font-bold">{fill(p.noReply, c)}</p>}
              <div className="flex w-full flex-col gap-3">
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setScene("balloons")} type="button">
                  {fill(noPressed ? p.noConfirmButton : p.yesButton, c)}
                </button>
                {!noPressed && (
                  <button className="btn-goofy w-full bg-sun text-lg" onClick={() => setNoPressed(true)} type="button">
                    {fill(p.noButton, c)}
                  </button>
                )}
              </div>
            </section>
          )}

          {scene === "balloons" && (
            <section key="balloons" className="anim-stage flex w-full flex-col items-center gap-4">
              <h1 className="font-display text-3xl font-black">{fill(p.balloonTitle, c)}</h1>
              <p className="font-semibold">{fill(p.balloonHint, c)}</p>
              <div className="grid w-full grid-cols-2 gap-3">
                {BALLOONS.map((index) => {
                  const isPopped = popped[index] ?? false;
                  const message = p.balloonMessages[index] ?? p.balloonMessages[0] ?? "";
                  return (
                    <div key={index} className="sticker flex min-h-40 flex-col items-center justify-center gap-2 bg-paper p-3">
                      <button
                        aria-label={fill(p.balloonButton, c).replace("{count}", String(index + 1))}
                        className={`grid h-20 w-20 place-items-center rounded-full text-6xl transition-transform ${isPopped ? "scale-75 opacity-45" : "anim-float active:scale-75"}`}
                        disabled={isPopped}
                        onClick={() => setPopped((items) => items.map((item, i) => (i === index ? true : item)))}
                        type="button"
                      >
                        {isPopped ? "💥" : "🎈"}
                      </button>
                      {isPopped && <p className="anim-pop text-sm font-bold">{fill(message, c)}</p>}
                    </div>
                  );
                })}
              </div>
              {allPopped && <p className="anim-pop font-black">{fill(p.balloonMessages[3] ?? "", c)}</p>}
              <button className="btn-goofy w-full bg-pop text-lg text-paper" disabled={!allPopped} onClick={() => setScene("cake")} type="button">
                {fill(p.balloonNext, c)}
              </button>
            </section>
          )}

          {scene === "cake" && (
            <section key="cake" className="anim-stage flex w-full flex-col items-center gap-5">
              <h1 className="font-display text-3xl font-black">{fill(p.cakeTitle, c)}</h1>
              <div className="relative text-8xl" aria-label="Birthday cake">
                <span>🎂</span>
                {!candleOut && <span className="anim-blink absolute left-1/2 top-0 -translate-x-1/2 text-3xl">🔥</span>}
              </div>
              <p className="sticker bg-sun p-4 font-semibold">{fill(candleOut ? p.cakeDone : p.cakeHint, c)}</p>
              {!candleOut ? (
                <button className="btn-goofy w-full bg-accent-fun text-xl text-paper" onClick={() => setCandleOut(true)} type="button">
                  {fill(p.cakeButton, c)}
                </button>
              ) : (
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setScene("bouquet")} type="button">
                  {fill(p.cakeNext, c)}
                </button>
              )}
            </section>
          )}

          {scene === "bouquet" && (
            <section key="bouquet" className="anim-stage flex w-full flex-col items-center gap-5">
              <h1 className="font-display text-3xl font-black">{fill(p.bouquetTitle, c)}</h1>
              <div className="flex items-center justify-center gap-1 text-6xl" aria-hidden="true">
                {FLOWER_EMOJIS.map((flower, index) => <span key={flower} className="anim-wobble" style={{ animationDelay: `${index * 0.18}s` }}>{flower}</span>)}
              </div>
              <div className="grid w-full grid-cols-2 gap-3">
                {p.bouquetMessages.slice(0, 4).map((message, index) => (
                  <p key={`${index}-${message}`} className="anim-float sticker flex min-h-24 items-center justify-center bg-sun p-3 text-sm font-bold leading-snug" style={{ animationDelay: `${index * 0.2}s` }}>
                    {fill(message, c)}
                  </p>
                ))}
              </div>
              <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setScene("memories")} type="button">
                {fill(p.bouquetNext, c)}
              </button>
            </section>
          )}

          {scene === "memories" && (
            <section key="memories" className="anim-stage flex w-full flex-col items-center gap-4">
              <h1 className="font-display text-3xl font-black">{fill(p.memoriesTitle, c)}</h1>
              <p className="font-semibold">{fill(p.memoriesHint, c)}</p>
              <div className="grid w-full grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((index) => {
                  const photo = p.photos[index];
                  const caption = p.photoCaptions[index] ?? "";
                  return (
                    <figure key={index} className="sticker overflow-hidden bg-paper text-left">
                      <div className="aspect-[4/5] overflow-hidden bg-sun/50">
                        {photo ? (
                          <img src={photo} alt={fill(caption, c)} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
                            <span className="text-4xl" aria-hidden="true">📸</span>
                            <span className="text-sm font-bold">{fill(p.photoPlaceholder, c)}</span>
                          </div>
                        )}
                      </div>
                      <figcaption className="min-h-12 p-2 text-sm font-bold leading-snug">{fill(caption, c)}</figcaption>
                    </figure>
                  );
                })}
              </div>
              <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setScene("letter")} type="button">
                {fill(p.memoriesNext, c)}
              </button>
            </section>
          )}

          {scene === "letter" && (
            <section key="letter" className="anim-stage flex w-full flex-col items-center gap-5">
              <h1 className="font-display text-3xl font-black">{fill(p.letterTitle, c)}</h1>
              {!letterOpen ? (
                <button className="envelope-open sticker grid aspect-[4/3] w-full place-items-center bg-sun text-8xl" onClick={() => setLetterOpen(true)} type="button">
                  <span aria-hidden="true">✉️</span>
                  <span className="sr-only">{fill(p.letterButton, c)}</span>
                </button>
              ) : (
                <div className="anim-pop sticker w-full bg-paper p-5 text-left">
                  <div className="mb-3 text-center text-5xl" aria-hidden="true">📜</div>
                  <p className="whitespace-pre-line text-lg font-semibold leading-relaxed">{fill(p.letterBody, c)}</p>
                </div>
              )}
              {!letterOpen ? (
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setLetterOpen(true)} type="button">
                  {fill(p.letterButton, c)}
                </button>
              ) : (
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setScene("final")} type="button">
                  {fill(p.letterNext, c)}
                </button>
              )}
            </section>
          )}

          {scene === "final" && (
            <section key="final" className="anim-stage flex w-full flex-col items-center gap-4">
              <div className="flex items-center gap-2 text-5xl" aria-hidden="true"><span className="anim-float">🎁</span><span className="anim-wobble">🧸</span><span className="anim-float [animation-delay:.5s]">🎉</span></div>
              <h1 className="font-display text-3xl font-black">{fill(p.finalTitle, c)}</h1>
              <p className="sticker bg-sun p-4 font-semibold">{fill(p.finalBody, c)}</p>
              {!revealed ? (
                <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={() => setRevealed(true)} type="button">
                  {fill(p.revealButton, c)}
                </button>
              ) : (
                <div className="anim-pop w-full space-y-3">
                  <p className="font-black">{fill(p.videoLabel, c)}</p>
                  {p.video ? (
                    <video controls playsInline preload="metadata" src={p.video} className="mx-auto aspect-[9/16] max-h-[38dvh] w-auto max-w-full rounded-xl border-[3px] border-ink bg-paper object-contain" />
                  ) : (
                    <div className="mx-auto flex aspect-[9/16] max-h-[38dvh] w-full max-w-[13rem] flex-col items-center justify-center gap-3 rounded-xl border-[3px] border-dashed border-ink bg-sun/50 p-4">
                      <span className="text-5xl" aria-hidden="true">▶️</span>
                      <p className="text-sm font-bold leading-snug">{fill(p.videoPlaceholder, c)}</p>
                    </div>
                  )}
                  <p className="sticker bg-paper p-3 font-semibold">{fill(p.enterButton, c)}</p>
                  <button className="btn-goofy w-full bg-accent-fun text-lg text-paper" onClick={onComplete} type="button">
                    {fill(p.finalButton, c)}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}