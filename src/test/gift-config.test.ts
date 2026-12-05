import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, STAGE_ORDER, mergeConfig, visibleStages } from "@/lib/gift-config";
import { isAllowedBirthdayVideo, isPhotoUploadPasswordValid } from "@/lib/gift.functions";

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
    expect(c.wheel.prizes.length).toBe(DEFAULT_CONFIG.wheel.prizes.length);
  });

  it("replaces old difficulty names with normal", () => {
    expect(mergeConfig({ game: { difficulty: "aasaan" } }).game.difficulty).toBe("normal");
  });

  it("keeps the added birthday moments inside existing stages", () => {
    const c = mergeConfig({ prelude: { title: "Welcome, {name}" } });
    expect(c.balloons.count).toBe(4);
    expect(c.surprisesIntro.flowerMessages).toHaveLength(4);
    expect(c.vault.photos).toEqual([]);
    expect(c.vault.captions).toHaveLength(4);
    expect(c.finale.reactionVideo).toBe("");
    expect(c.prelude.title).toBe("Welcome, {name}");
  });
});

describe("new mini-games", () => {
  it("adds Karela Maaro, Jodi Milao and Cake Tower to older saves", () => {
    const c = mergeConfig({ name: "Riya", game: { title: "Purana" } });
    expect(c.showWhack && c.showMemory && c.showStacker).toBe(true);
    expect(c.stacker.target).toBe(10);
    expect(c.whack.lives).toBe(3);
  });

  it("plays games in the fixed order and skips hidden ones", () => {
    const c = mergeConfig({ showMemory: false });
    const v = visibleStages(c);
    expect(v[0]).toBe("opening");
    expect(v.at(-1)).toBe("finale");
    expect(v).not.toContain("memory");
    expect(v.indexOf("whack")).toBeLessThan(v.indexOf("chaos"));
    expect(visibleStages(DEFAULT_CONFIG)).toEqual(STAGE_ORDER);
  });

  it("lets the creator hide each added game independently", () => {
    const controls = [
      ["showKnowMe", "knowMe"],
      ["showSongs", "songs"],
      ["showJigsaw", "jigsaw"],
      ["showWordSearch", "wordSearch"],
      ["showScramble", "scramble"],
      ["showCake", "cakeDecor"],
      ["showScratch", "scratch"],
      ["showTreasure", "treasure"],
      ["showTruthDare", "truthDare"],
      ["showMeter", "meter"],
      ["showVault", "vault"],
    ] as const;

    for (const [flag, stage] of controls) {
      expect(visibleStages(mergeConfig({ [flag]: false }))).not.toContain(stage);
    }
  });
});

describe("photo upload access", () => {
  it("requires a previously saved creator password and an exact hash match", () => {
    expect(isPhotoUploadPasswordValid(null, "hash")).toBe(false);
    expect(isPhotoUploadPasswordValid(undefined, "hash")).toBe(false);
    expect(isPhotoUploadPasswordValid("saved-hash", "wrong-hash")).toBe(false);
    expect(isPhotoUploadPasswordValid("saved-hash", "saved-hash")).toBe(true);
  });

  it("only accepts MP4 or WebM reaction videos up to 50 MB", () => {
    expect(isAllowedBirthdayVideo("video/mp4", 50 * 1024 * 1024)).toBe(true);
    expect(isAllowedBirthdayVideo("video/webm", 1024)).toBe(true);
    expect(isAllowedBirthdayVideo("video/quicktime", 1024)).toBe(false);
    expect(isAllowedBirthdayVideo("video/mp4", 50 * 1024 * 1024 + 1)).toBe(false);
  });
});
