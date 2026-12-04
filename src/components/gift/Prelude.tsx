import { useState } from "react";
import { fill, type GiftConfig } from "@/lib/gift-config";

type PreludeProps = { c: GiftConfig; onComplete: () => void; embedded?: boolean };

export function Prelude({ c, onComplete, embedded = false }: PreludeProps) {
  const p = c.prelude;
  const [noPressed, setNoPressed] = useState(false);
  const surfaceClass = embedded
    ? "absolute inset-0 z-30 h-full min-h-0"
    : "fixed inset-0 z-[80] h-dvh min-h-dvh";

  return (
    <div className={`${surfaceClass} flex justify-center overflow-hidden bg-paper`}>
      <main className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-paper bg-dots text-ink shadow-xl">
        <button className="btn-mini absolute right-4 top-4 z-20 bg-paper" onClick={onComplete} type="button">
          {fill(p.skipButton, c)}
        </button>
        <div className="flex min-h-full flex-1 flex-col items-center justify-start gap-5 px-5 pb-8 pt-16 text-center">
          <section className="anim-stage flex w-full flex-col items-center gap-5">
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
              <button className="btn-goofy w-full bg-pop text-lg text-paper" onClick={onComplete} type="button">
                {fill(noPressed ? p.noConfirmButton : p.yesButton, c)}
              </button>
              {!noPressed && (
                <button className="btn-goofy w-full bg-sun text-lg" onClick={() => setNoPressed(true)} type="button">
                  {fill(p.noButton, c)}
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}