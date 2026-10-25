/** Pure rules shared by the games (kept separate so they can be tested). */

export const segments = (s: string) => Array.from(new Intl.Segmenter().segment(s ?? "")).map((x) => x.segment).filter((x) => x.trim());

/** "Question | *right | wrong | wrong" → the option starting with * is correct (first option if none marked). */
export function parseChoice(line: string) {
  const parts = String(line ?? "").split("|").map((x) => x.trim());
  const q = parts[0] ?? "";
  const raw = parts.slice(1).filter(Boolean);
  let correct = raw.findIndex((o) => o.startsWith("*"));
  if (correct < 0) correct = 0;
  return { q, options: raw.map((o) => o.replace(/^\*\s*/, "")), correct };
}

/** Lenient answer check for typed answers: ignores case, spaces and punctuation. */
export const normalize = (s: string) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
export const answerMatches = (typed: string, answer: string) => {
  const t = normalize(typed);
  return t.length > 0 && String(answer ?? "").split("/").some((a) => normalize(a) === t);
};

/** The dosti meter jumps around but always lands on 100. */
export function meterSequence(steps: number): number[] {
  const n = Math.max(1, steps);
  const seq = Array.from({ length: n }, (_, i) => Math.round(((i * 37 + 23) % 97) * 0.9));
  return [...seq, 100];
}

/** Word search: uppercase letters only, no longer than the grid. */
export function cleanWords(list: string, size: number): string[] {
  return Array.from(new Set(String(list ?? "").split(/[|,\n]/).map((w) => w.toUpperCase().replace(/[^A-Z]/g, "")).filter((w) => w.length >= 2 && w.length <= size)));
}

/** Parse "C4 D4:2 - E4" into [freq|0, beats] pairs. */
export function parseNotes(notes: string): [number, number][] {
  const base: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  return String(notes ?? "").trim().split(/\s+/).filter(Boolean).map((tok) => {
    const [n, b] = tok.split(":");
    const beats = Math.max(0.25, Number(b) || 1);
    const m = /^([A-G])(#|b)?(\d)$/.exec(n ?? "");
    if (!m) return [0, beats];
    const semi = base[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) - 4) * 12;
    return [440 * Math.pow(2, semi / 12), beats];
  });
}
