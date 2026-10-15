import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { checkPassword, getGift, saveGift } from "@/lib/gift.functions";
import { DEFAULT_CONFIG, mergeConfig, type GiftConfig } from "@/lib/gift-config";
import { Experience } from "@/components/gift/Experience";

export const Route = createFileRoute("/edit")({
  head: () => ({
    meta: [
      { title: "Customize Gift — Birthday Mission editor" },
      { name: "description", content: "Creator-only editor for personalising the birthday gift." },
      { property: "og:title", content: "Customize Gift — Birthday Mission editor" },
      { property: "og:description", content: "Creator-only editor for personalising the birthday gift." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: () => getGift(),
  component: Editor,
});

type Stage = "opening" | "game" | "chaos" | "surprises" | "finale";
type Field = { path: string; label: string; kind?: "text" | "long" | "color" | "number" | "select" | "bool" | "list"; options?: string[] };

const SECTIONS: { id: string; title: string; stage: Stage; fields: Field[] }[] = [
  {
    id: "basics", title: "Basics & look", stage: "opening",
    fields: [
      { path: "name", label: "Her name (use {name} in any text)" },
      { path: "nickname", label: "Nickname (use {nickname} in any text)" },
      { path: "theme.pop", label: "Main color", kind: "color" },
      { path: "theme.sun", label: "Second color", kind: "color" },
      { path: "theme.paper", label: "Background color", kind: "color" },
      { path: "theme.ink", label: "Text / outline color", kind: "color" },
      { path: "theme.finale", label: "Final screen background", kind: "color" },
      { path: "theme.font", label: "Font", kind: "select", options: ["Bricolage Grotesque", "Baloo 2", "Fredoka", "Caveat"] },
      { path: "animation", label: "Animation intensity", kind: "select", options: ["chill", "normal", "pagal"] },
      { path: "showChaos", label: "Show the frog complaint stage", kind: "bool" },
      { path: "showSurprises", label: "Show the surprise boxes stage", kind: "bool" },
    ],
  },
  {
    id: "opening", title: "1. Opening", stage: "opening",
    fields: [
      { path: "opening.alert", label: "Blinking alert" },
      { path: "opening.title", label: "Heading" },
      { path: "opening.body", label: "Message", kind: "long" },
      { path: "opening.button", label: "Start button" },
    ],
  },
  {
    id: "game", title: "2. Mini-game", stage: "game",
    fields: [
      { path: "game.title", label: "Title" },
      { path: "game.howTo", label: "Instructions", kind: "long" },
      { path: "game.startButton", label: "Start button" },
      { path: "game.target", label: "Items to catch to win", kind: "number" },
      { path: "game.seconds", label: "Time limit (seconds)", kind: "number" },
      { path: "game.speed", label: "Difficulty", kind: "select", options: ["aasaan", "normal", "tough"] },
      { path: "game.goodItems", label: "Good falling emojis" },
      { path: "game.badItems", label: "Bad falling emojis (leave empty for none)" },
      { path: "game.goodReaction", label: "Catch reactions (separate with | )" },
      { path: "game.badReaction", label: "Bad-catch reactions (separate with | )" },
      { path: "game.winTitle", label: "Win message" },
      { path: "game.loseTitle", label: "Low-score message" },
      { path: "game.nextButton", label: "Continue button" },
      { path: "game.retryButton", label: "Retry button" },
    ],
  },
  {
    id: "chaos", title: "3. Chaos (frog complaints)", stage: "chaos",
    fields: [
      { path: "chaos.character", label: "Character emoji" },
      { path: "chaos.intro", label: "Intro line", kind: "long" },
      { path: "chaos.complaints", label: "Complaints (one per line)", kind: "list" },
      { path: "chaos.buttonLabel", label: "Running-away button label" },
      { path: "chaos.buttonDodges", label: "Lines while button runs away (one per line)", kind: "list" },
      { path: "chaos.verdict", label: "Final verdict", kind: "long" },
      { path: "chaos.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "surprises", title: "4. Surprise boxes", stage: "surprises",
    fields: [
      { path: "surprisesIntro.title", label: "Title" },
      { path: "surprisesIntro.hint", label: "Hint", kind: "long" },
      { path: "surprisesIntro.lockedHint", label: "Nudge if nothing opened" },
      { path: "surprisesIntro.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "finale", title: "5. Final reveal", stage: "finale",
    fields: [
      { path: "finale.preTitle", label: "Small line above" },
      { path: "finale.title", label: "Big birthday heading" },
      { path: "finale.message", label: "Heartfelt message", kind: "long" },
      { path: "finale.signoff", label: "Sign-off (your name)" },
      { path: "finale.lastButton", label: "Last surprise button" },
      { path: "finale.lastMessage", label: "Last surprise message", kind: "long" },
      { path: "finale.replayButton", label: "Replay button" },
    ],
  },
];

function getPath(o: unknown, p: string): unknown {
  return p.split(".").reduce<unknown>((a, k) => (a as Record<string, unknown>)?.[k], o);
}
function setPath<T>(o: T, p: string, v: unknown): T {
  const keys = p.split(".");
  const copy = structuredClone(o) as Record<string, unknown>;
  let cur = copy;
  keys.slice(0, -1).forEach((k) => (cur = cur[k] as Record<string, unknown>));
  cur[keys[keys.length - 1]!] = v;
  return copy as T;
}

const DRAFT_KEY = "bday-gift-draft";
const PW_KEY = "bday-gift-pw";

function Editor() {
  const loaded = Route.useLoaderData();
  const savedRef = useRef<GiftConfig>(mergeConfig(JSON.parse(loaded.json)));
  const [cfg, setCfg] = useState<GiftConfig>(savedRef.current);
  const [past, setPast] = useState<GiftConfig[]>([]);
  const [future, setFuture] = useState<GiftConfig[]>([]);
  const [section, setSection] = useState("basics");
  const [previewStage, setPreviewStage] = useState<Stage>("opening");
  const [fullPreview, setFullPreview] = useState(false);
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(!loaded.hasPassword);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "err"; msg?: string }>({ kind: "idle" });
  const [hasPw, setHasPw] = useState(loaded.hasPassword);

  const dirty = JSON.stringify(cfg) !== JSON.stringify(savedRef.current);

  useEffect(() => {
    const pw = sessionStorage.getItem(PW_KEY);
    if (pw) setPassword(pw);
    const d = localStorage.getItem(DRAFT_KEY);
    if (d) {
      try {
        const parsed = mergeConfig(JSON.parse(d));
        if (JSON.stringify(parsed) !== JSON.stringify(savedRef.current)) setCfg(parsed);
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    if (dirty) localStorage.setItem(DRAFT_KEY, JSON.stringify(cfg));
    else localStorage.removeItem(DRAFT_KEY);
  }, [cfg, dirty]);

  const update = (next: GiftConfig) => {
    setPast((p) => [...p.slice(-60), cfg]);
    setFuture([]);
    setCfg(next);
    if (status.kind !== "saving") setStatus({ kind: "idle" });
  };
  const undo = () => { if (!past.length) return; setFuture((f) => [cfg, ...f]); setCfg(past[past.length - 1]!); setPast((p) => p.slice(0, -1)); };
  const redo = () => { if (!future.length) return; setPast((p) => [...p, cfg]); setCfg(future[0]!); setFuture((f) => f.slice(1)); };

  const save = async () => {
    if (password.length < 4) { setStatus({ kind: "err", msg: hasPw ? "Enter your creator password first." : "Choose a creator password (min 4 characters) to protect your gift." }); return; }
    setStatus({ kind: "saving" });
    try {
      await saveGift({ data: { password, data: cfg } });
      savedRef.current = cfg;
      sessionStorage.setItem(PW_KEY, password);
      localStorage.removeItem(DRAFT_KEY);
      setHasPw(true);
      setStatus({ kind: "ok", msg: "Saved! Anyone opening the gift link now sees this version." });
    } catch (e) {
      setStatus({ kind: "err", msg: e instanceof Error ? e.message : "Saving failed." });
    }
  };
  const cancel = () => { if (!dirty || confirm("Discard all unsaved changes?")) { update(savedRef.current); setStatus({ kind: "idle" }); } };
  const reset = () => { if (confirm("Reset EVERYTHING to the default template? (You still need to Save afterwards.)")) update(DEFAULT_CONFIG); };

  if (!unlocked) return <Unlock onUnlock={(pw) => { setPassword(pw); sessionStorage.setItem(PW_KEY, pw); setUnlocked(true); }} />;

  if (fullPreview) {
    return (
      <div>
        <Experience c={cfg} />
        <button className="fixed left-3 top-3 z-[60] rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper shadow-lg" onClick={() => setFullPreview(false)}>
          ← Back to editor
        </button>
      </div>
    );
  }

  const sec = SECTIONS.find((s) => s.id === section)!;

  return (
    <div className="min-h-dvh bg-muted text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <h1 className="mr-auto text-lg font-bold">🎁 Customize Gift</h1>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${dirty ? "bg-sun text-ink" : "bg-secondary text-secondary-foreground"}`}>
            {dirty ? "● Unsaved changes" : "✓ All saved"}
          </span>
          <button className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40" disabled={!past.length} onClick={undo}>↶ Undo</button>
          <button className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40" disabled={!future.length} onClick={redo}>↷ Redo</button>
          <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => setFullPreview(true)}>▶ Preview Gift</button>
          <button className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40" disabled={!dirty} onClick={cancel}>Cancel</button>
          <button className="rounded-md border px-3 py-1.5 text-sm text-destructive" onClick={reset}>Reset to Default</button>
          <button className="rounded-md bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground disabled:opacity-50" disabled={status.kind === "saving"} onClick={save}>
            {status.kind === "saving" ? "Saving…" : "Save Changes"}
          </button>
        </div>
        <div className="mx-auto mt-2 flex max-w-6xl flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-muted-foreground">{hasPw ? "Creator password:" : "Set a creator password:"}</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-40 rounded-md border bg-background px-2 py-1" placeholder="min 4 characters" />
          </label>
          {status.msg && <span className={status.kind === "err" ? "font-semibold text-destructive" : "font-semibold text-primary"}>{status.msg}</span>}
          <Link to="/" className="ml-auto underline">Open recipient view →</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 p-4 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <button key={s.id} onClick={() => { setSection(s.id); setPreviewStage(s.stage); }}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${section === s.id ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                {s.title}
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-xl border bg-background p-4">
            {sec.fields.map((f) => <FieldInput key={f.path} f={f} value={getPath(cfg, f.path)} onChange={(v) => update(setPath(cfg, f.path, v))} />)}
            {section === "surprises" && <SurpriseEditor cfg={cfg} update={update} />}
          </div>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-2 text-center text-sm text-muted-foreground">Live preview — tap a section tab to jump here</p>
          <div className="mx-auto h-[720px] w-[360px] overflow-y-auto rounded-[2.5rem] border-[10px] border-foreground bg-background" style={{ transform: "translateZ(0)" }}>
            <Experience key={previewStage} c={cfg} startAt={previewStage} />
          </div>
        </div>
      </div>
    </div>
  );
}

function FieldInput({ f, value, onChange }: { f: Field; value: unknown; onChange: (v: unknown) => void }) {
  const base = "w-full rounded-md border bg-background px-3 py-2 text-sm";
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{f.label}</span>
      {f.kind === "long" ? <textarea className={base} rows={3} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
        : f.kind === "list" ? <textarea className={base} rows={4} value={(value as string[]).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
        : f.kind === "color" ? <input type="color" className="h-10 w-20 rounded border" value={String(value)} onChange={(e) => onChange(e.target.value)} />
        : f.kind === "number" ? <input type="number" min={1} className={base} value={Number(value)} onChange={(e) => onChange(Math.max(1, Number(e.target.value) || 1))} />
        : f.kind === "bool" ? <input type="checkbox" className="h-5 w-5" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        : f.kind === "select" ? <select className={base} value={String(value)} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
        : <input className={base} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

function SurpriseEditor({ cfg, update }: { cfg: GiftConfig; update: (c: GiftConfig) => void }) {
  const set = (list: GiftConfig["surprises"]) => update({ ...cfg, surprises: list });
  const list = cfg.surprises;
  return (
    <div className="space-y-3 border-t pt-4">
      <p className="font-semibold">Surprise boxes (order = order shown)</p>
      {list.map((s, i) => (
        <div key={s.id} className="space-y-2 rounded-lg border p-3">
          <div className="flex gap-2">
            <input className="w-14 rounded-md border px-2 py-1 text-center" value={s.emoji} onChange={(e) => set(list.map((x) => (x.id === s.id ? { ...x, emoji: e.target.value } : x)))} />
            <input className="flex-1 rounded-md border px-2 py-1" value={s.label} onChange={(e) => set(list.map((x) => (x.id === s.id ? { ...x, label: e.target.value } : x)))} />
          </div>
          <textarea className="w-full rounded-md border px-2 py-1 text-sm" rows={2} value={s.message} onChange={(e) => set(list.map((x) => (x.id === s.id ? { ...x, message: e.target.value } : x)))} />
          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="checkbox" checked={s.visible} onChange={(e) => set(list.map((x) => (x.id === s.id ? { ...x, visible: e.target.checked } : x)))} /> Visible</label>
            <button disabled={i === 0} className="underline disabled:opacity-30" onClick={() => { const l = [...list]; const t = l[i]; l[i] = l[i - 1]!; l[i - 1] = t!; set(l); }}>↑ Up</button>
            <button disabled={i === list.length - 1} className="underline disabled:opacity-30" onClick={() => { const l = [...list]; const t = l[i]; l[i] = l[i + 1]!; l[i + 1] = t!; set(l); }}>↓ Down</button>
            <button className="text-destructive underline" onClick={() => set(list.filter((x) => x.id !== s.id))}>Delete</button>
          </div>
        </div>
      ))}
      <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => set([...list, { id: "s" + Date.now(), emoji: "🎀", label: "Naya dabba", message: "[Apna message likho]", visible: true }])}>+ Add surprise box</button>
    </div>
  );
}

function Unlock({ onUnlock }: { onUnlock: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted p-4">
      <form className="w-full max-w-sm space-y-3 rounded-xl border bg-background p-6" onSubmit={async (e) => {
        e.preventDefault();
        const r = await checkPassword({ data: { password: pw } });
        if (r.ok) onUnlock(pw); else setErr("Wrong password.");
      }}>
        <h1 className="text-xl font-bold">🎁 Creator login</h1>
        <p className="text-sm text-muted-foreground">Enter the creator password you set when you first saved.</p>
        <input type="password" className="w-full rounded-md border px-3 py-2" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        {err && <p className="text-sm text-destructive">{err}</p>}
        <button className="w-full rounded-md bg-primary py-2 font-bold text-primary-foreground">Unlock editor</button>
      </form>
    </div>
  );
}
