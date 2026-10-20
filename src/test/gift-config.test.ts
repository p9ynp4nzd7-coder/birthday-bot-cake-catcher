import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, mergeConfig } from "@/lib/gift-config";

describe("mergeConfig", () => {
  it("keeps the creator's saved text when upgrading", () => {
    const c = mergeConfig({ name: "Riya", finale: { title: "Mera title" } });
    expect(c.name).toBe("Riya");
    expect(c.finale.title).toBe("Mera title");
  });

  it("adds the new quiz, balloon and wheel stages to older saves", () => {
    const c = mergeConfig({ name: "Riya" });
    expect(c.showQuiz && c.showBalloons && c.showWheel).toBe(true);
    expect(c.quiz.questions.length).toBe(DEFAULT_CONFIG.quiz.questions.length);
    expect(c.wheel.prizes.length).toBe(8);
  });

  it("replaces old difficulty names with normal", () => {
    expect(mergeConfig({ game: { difficulty: "aasaan" } }).game.difficulty).toBe("normal");
  });
});
