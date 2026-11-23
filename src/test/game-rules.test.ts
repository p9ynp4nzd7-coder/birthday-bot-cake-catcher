import { describe, expect, it } from "vitest";
import { answerMatches, cleanWords, meterSequence, parseChoice, parseNotes } from "@/lib/game-rules";

describe("birthday game rules", () => {
  it("uses the marked option as the correct answer", () => {
    expect(parseChoice("Favourite drink? | tea | *chai")).toEqual({
      q: "Favourite drink?",
      options: ["tea", "chai"],
      correct: 1,
    });
  });

  it("matches typed answers without case, spaces, punctuation, or alias differences", () => {
    expect(answerMatches("Masala-Chai!", "chai / masala chai")).toBe(true);
    expect(answerMatches("", "chai")).toBe(false);
  });

  it("keeps unique word-search entries that fit a five-letter grid", () => {
    expect(cleanWords("Riya | CHAI, pizza\nx | CHAI", 5)).toEqual(["RIYA", "CHAI", "PIZZA"]);
  });

  it("always ends the friendship meter at 100", () => {
    expect(meterSequence(3).at(-1)).toBe(100);
  });

  it("parses the A4 tone and a rest for the tune game", () => {
    const notes = parseNotes("A4:2 -");
    expect(notes[0]?.[0]).toBe(440);
    expect(notes[0]?.[1]).toBe(2);
    expect(notes[1]?.[0]).toBe(0);
  });
});