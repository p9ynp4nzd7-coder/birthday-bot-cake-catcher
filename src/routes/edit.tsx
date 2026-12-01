import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { checkPassword, createPreludeVideoUpload, getGift, isAllowedPreludeVideo, saveGift, uploadPhoto } from "@/lib/gift.functions";
import { DEFAULT_CONFIG, MOVABLES, STAGE_ORDER, layoutOf, mergeConfig, type BoxAnim, type GiftConfig, type LayoutItem, type StageId, type Surprise } from "@/lib/gift-config";
import { Experience } from "@/components/gift/Experience";
import { Prelude } from "@/components/gift/Prelude";
import { EditContext } from "@/components/gift/fx";
import { supabase } from "@/integrations/supabase/client";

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

type Stage = StageId;
type Field = { path: string; label: string; kind?: "text" | "long" | "color" | "number" | "select" | "bool" | "list" | "date" | "photo" | "photos" | "video"; options?: string[]; min?: number; max?: number; maxPhotos?: number };

const SECTIONS: { id: string; title: string; stage: Stage; fields: Field[] }[] = [
  {
    id: "basics", title: "Basics & Look", stage: "opening",
    fields: [
      { path: "name", label: "Her name (use {name} in any text)" },
      { path: "nickname", label: "Nickname (use {nickname} in any text)" },
      { path: "theme.pop", label: "Main color (buttons)", kind: "color" },
      { path: "theme.sun", label: "Yellow accent", kind: "color" },
      { path: "theme.accent", label: "Teal accent", kind: "color" },
      { path: "theme.paper", label: "Background color", kind: "color" },
      { path: "theme.ink", label: "Text / outline color", kind: "color" },
      { path: "theme.finale", label: "Final / wheel background", kind: "color" },
      { path: "theme.font", label: "Font", kind: "select", options: ["Bricolage Grotesque", "Baloo 2", "Fredoka", "Caveat"] },
      { path: "theme.textSize", label: "Text size (%)", kind: "number", min: 80, max: 140 },
      { path: "showQuiz", label: "Show the IQ quiz", kind: "bool" },
      { path: "showWhack", label: "Show Karela Maaro (whack game)", kind: "bool" },
      { path: "showMemory", label: "Show Jodi Milao (memory cards)", kind: "bool" },
      { path: "showStacker", label: "Show Cake Tower (stacking game)", kind: "bool" },
      { path: "showChaos", label: "Show the cat stage", kind: "bool" },
      { path: "showBalloons", label: "Show the balloon pop", kind: "bool" },
      { path: "showSurprises", label: "Show the surprise boxes", kind: "bool" },
      { path: "showWheel", label: "Show the wheel of fortune", kind: "bool" },
      { path: "showKnowMe", label: "Show the know-me quiz", kind: "bool" },
      { path: "showSongs", label: "Show guess the tune", kind: "bool" },
      { path: "showJigsaw", label: "Show the photo puzzle", kind: "bool" },
      { path: "showWordSearch", label: "Show the word search", kind: "bool" },
      { path: "showScramble", label: "Show scrambled words", kind: "bool" },
      { path: "showCake", label: "Show cake decorating", kind: "bool" },
      { path: "showScratch", label: "Show the scratch card", kind: "bool" },
      { path: "showTreasure", label: "Show the treasure hunt", kind: "bool" },
      { path: "showTruthDare", label: "Show truth or dare", kind: "bool" },
      { path: "showMeter", label: "Show the friendship meter", kind: "bool" },
      { path: "showVault", label: "Show the memory locker", kind: "bool" },
    ],
  },
  {
    id: "prelude", title: "Intro & Media", stage: "opening",
    fields: [
      { path: "prelude.title", label: "Welcome heading" },
      { path: "prelude.intro", label: "Welcome message", kind: "long" },
      { path: "prelude.question", label: "Yes / no question", kind: "long" },
      { path: "prelude.yesButton", label: "Yes button" },
      { path: "prelude.noButton", label: "No button" },
      { path: "prelude.noReply", label: "No-button reaction" },
      { path: "prelude.noConfirmButton", label: "Follow-up button" },
      { path: "prelude.skipButton", label: "Skip button" },
      { path: "prelude.balloonTitle", label: "Balloon screen title" },
      { path: "prelude.balloonHint", label: "Balloon instructions", kind: "long" },
      { path: "prelude.balloonMessages", label: "Four balloon messages (one per line)", kind: "list" },
      { path: "prelude.balloonButton", label: "Balloon button ({count} becomes its number)" },
      { path: "prelude.balloonNext", label: "Continue to cake" },
      { path: "prelude.cakeTitle", label: "Cake screen title" },
      { path: "prelude.cakeHint", label: "Candle instructions", kind: "long" },
      { path: "prelude.cakeButton", label: "Blow-out button" },
      { path: "prelude.cakeDone", label: "After blowing out the candle" },
      { path: "prelude.cakeNext", label: "Continue to flowers" },
      { path: "prelude.bouquetTitle", label: "Flower screen title" },
      { path: "prelude.bouquetMessages", label: "Floating messages (one per line)", kind: "list" },
      { path: "prelude.bouquetNext", label: "Continue to photos" },
      { path: "prelude.memoriesTitle", label: "Photo memories title" },
      { path: "prelude.memoriesHint", label: "Photo memories note", kind: "long" },
      { path: "prelude.photos", label: "Four individual photo slots", kind: "photos", maxPhotos: 4 },
      { path: "prelude.photoCaptions", label: "Captions in photo order (one per line)", kind: "list" },
      { path: "prelude.photoPlaceholder", label: "Missing-photo placeholder" },
      { path: "prelude.memoriesNext", label: "Continue to letter" },
      { path: "prelude.letterTitle", label: "Letter title" },
      { path: "prelude.letterBody", label: "Personal letter", kind: "long" },
      { path: "prelude.letterButton", label: "Open-envelope button" },
      { path: "prelude.letterNext", label: "Continue to final reveal" },
      { path: "prelude.finalTitle", label: "Final reveal title" },
      { path: "prelude.finalBody", label: "Final reveal message", kind: "long" },
      { path: "prelude.revealButton", label: "Reveal button" },
      { path: "prelude.videoLabel", label: "Reaction video label" },
      { path: "prelude.videoPlaceholder", label: "Missing-video placeholder", kind: "long" },
      { path: "prelude.video", label: "Portrait reaction video (MP4 or WebM, up to 50 MB)", kind: "video" },
      { path: "prelude.enterButton", label: "Line above the existing gift" },
      { path: "prelude.finalButton", label: "Enter-existing-gift button" },
    ],
  },
  {
    id: "opening", title: "Opening", stage: "opening",
    fields: [
      { path: "opening.alert", label: "Blinking alert" },
      { path: "opening.errorTitle", label: "Fake error title" },
      { path: "opening.errorReason", label: "Fake error reason (typed out)", kind: "long" },
      { path: "opening.typingSpeed", label: "Typing speed (ms per letter, 0 = instant)", kind: "number", min: 0, max: 200 },
      { path: "opening.robotLines", label: "Robot lines when tapped (one per line)", kind: "list" },
      { path: "opening.fixButton", label: "Fix button" },
      { path: "opening.fixReplies", label: "Fix button replies (one per line)", kind: "list" },
      { path: "opening.ignoreButton", label: "Ignore button" },
      { path: "opening.skipButton", label: "Skip intro button" },
      { path: "opening.loadingText", label: "Loading text" },
      { path: "opening.loadingMs", label: "Loading time (ms)", kind: "number", min: 300, max: 10000 },
      { path: "opening.countdownDate", label: "Birthday date for countdown", kind: "date" },
      { path: "opening.countdownText", label: "Countdown heading" },
      { path: "opening.countdownDone", label: "Message when birthday arrives" },
      { path: "opening.title", label: "Heading after loading" },
      { path: "opening.body", label: "Message", kind: "long" },
      { path: "opening.button", label: "Start button" },
    ],
  },
  {
    id: "game", title: "Mini-game", stage: "game",
    fields: [
      { path: "game.title", label: "Title" },
      { path: "game.howTo", label: "Instructions", kind: "long" },
      { path: "game.startButton", label: "Start button" },
      { path: "game.difficulty", label: "Difficulty", kind: "select", options: ["easy", "normal", "hard", "custom"] },
      { path: "game.target", label: "Points needed to win", kind: "number", min: 1, max: 500 },
      { path: "game.seconds", label: "Time limit (seconds)", kind: "number", min: 5, max: 300 },
      { path: "game.lives", label: "Lives (custom difficulty)", kind: "number", min: 1, max: 10 },
      { path: "game.spawnEvery", label: "Spawn gap (custom, lower = more items)", kind: "number", min: 8, max: 200 },
      { path: "game.fallSpeed", label: "Fall speed (custom, e.g. 0.85)", kind: "number", min: 0.1, max: 5 },
      { path: "game.rampPer10s", label: "Gets faster every 10s by (%)", kind: "number", min: 0, max: 100 },
      { path: "game.pointsGood", label: "Points per catch", kind: "number", min: 1, max: 50 },
      { path: "game.penaltyBad", label: "Points lost on bad catch", kind: "number", min: 0, max: 50 },
      { path: "game.comboEvery", label: "Combo multiplier every N catches", kind: "number", min: 1, max: 50 },
      { path: "game.powerups", label: "Power-ups (shield, slow-mo, magnet, coins)", kind: "bool" },
      { path: "game.goodItems", label: "Good falling emojis" },
      { path: "game.badItems", label: "Bad falling emojis (leave empty for none)" },
      { path: "game.goodReaction", label: "Catch reactions (separate with | )" },
      { path: "game.badReaction", label: "Bad-catch reactions (separate with | )" },
      { path: "game.winTitle", label: "Win message" },
      { path: "game.loseTitle", label: "Low-score message" },
      { path: "game.nextButton", label: "Continue button" },
      { path: "game.retryButton", label: "Retry button" },
      { path: "game.skipButton", label: "Skip game button" },
    ],
  },
  {
    id: "quiz", title: "IQ Quiz", stage: "quiz",
    fields: [
      { path: "quiz.title", label: "Title" },
      { path: "quiz.intro", label: "Intro", kind: "long" },
      { path: "quiz.questions", label: "Questions — one per line: Question | Option A | Option B | Option C", kind: "list" },
      { path: "quiz.reactions", label: "Reactions after answering (one per line)", kind: "list" },
      { path: "quiz.resultTitle", label: "Result title ({score} and {total} work here)" },
      { path: "quiz.resultBody", label: "Result message", kind: "long" },
      { path: "quiz.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "whack", title: "Karela Maaro", stage: "whack",
    fields: [
      ...gameText("whack"),
      { path: "whack.seconds", label: "Time limit (seconds)", kind: "number", min: 5, max: 300 },
      { path: "whack.target", label: "Points needed to win", kind: "number", min: 1, max: 300 },
      { path: "whack.lives", label: "Lives", kind: "number", min: 1, max: 10 },
      { path: "whack.upTime", label: "How long each target stays up (ms, lower = harder)", kind: "number", min: 450, max: 4000 },
      { path: "whack.hitItems", label: "Emojis to hit" },
      { path: "whack.avoidItems", label: "Emojis NOT to hit (leave empty for none)" },
      { path: "whack.bonusItem", label: "Bonus emoji (+5 points)" },
      { path: "whack.hitLines", label: "Hit reactions (separate with | )" },
      { path: "whack.avoidLines", label: "Wrong-hit reactions (separate with | )" },
      { path: "whack.twistLine", label: "Halfway twist message (it speeds up)" },
    ],
  },
  {
    id: "memory", title: "Jodi Milao", stage: "memory",
    fields: [
      ...gameText("memory"),
      { path: "memory.pairs", label: "Card emojis (one per pair, max 8)" },
      { path: "memory.photos", label: "Card photos (upload at least 2; uses photos instead of emojis)", kind: "photos", maxPhotos: 8 },
      { path: "memory.seconds", label: "Time limit (seconds)", kind: "number", min: 10, max: 300 },
      { path: "memory.jokers", label: "Add 2 sneaky Joker cards that shuffle everything", kind: "bool" },
      { path: "memory.jokerLine", label: "Joker message" },
      { path: "memory.matchLines", label: "Match reactions (separate with | )" },
      { path: "memory.missLines", label: "Wrong pair reactions (separate with | )" },
    ],
  },
  {
    id: "stacker", title: "Cake Tower", stage: "stacker",
    fields: [
      ...gameText("stacker"),
      { path: "stacker.target", label: "Layers needed to win", kind: "number", min: 3, max: 30 },
      { path: "stacker.lives", label: "Lives", kind: "number", min: 1, max: 10 },
      { path: "stacker.speed", label: "Swing speed (1 = normal)", kind: "number", min: 0.2, max: 4 },
      { path: "stacker.perfectLines", label: "Perfect drop reactions (separate with | )" },
      { path: "stacker.trimLines", label: "Trimmed drop reactions (separate with | )" },
      { path: "stacker.missLines", label: "Missed drop reactions (separate with | )" },
      { path: "stacker.twistLine", label: "Halfway twist message (it speeds up)" },
    ],
  },
  {
    id: "chaos", title: "Cat", stage: "chaos",
    fields: [
      { path: "chaos.title", label: "Title" },
      { path: "chaos.character", label: "Character emoji" },
      { path: "chaos.intro", label: "Intro line", kind: "long" },
      { path: "chaos.complaints", label: "Complaints (one per line)", kind: "list" },
      { path: "chaos.tapReactions", label: "Reactions when the cat is tapped (one per line)", kind: "list" },
      { path: "chaos.rareLines", label: "Rare secret lines (one per line)", kind: "list" },
      { path: "chaos.rareChance", label: "Rare line chance (%)", kind: "number", min: 0, max: 100 },
      { path: "chaos.bossEnabled", label: "Mini boss challenge", kind: "bool" },
      { path: "chaos.bossTitle", label: "Boss title", kind: "long" },
      { path: "chaos.bossTaps", label: "Taps to calm the boss", kind: "number", min: 1, max: 100 },
      { path: "chaos.bossSeconds", label: "Boss time (seconds)", kind: "number", min: 2, max: 60 },
      { path: "chaos.bossWin", label: "Boss win line" },
      { path: "chaos.bossLose", label: "Boss lose line" },
      { path: "chaos.buttonLabel", label: "Runaway button label" },
      { path: "chaos.buttonDodges", label: "Lines while button runs away (one per line)", kind: "list" },
      { path: "chaos.buttonAttempts", label: "Dodges before it can be caught", kind: "number", min: 0, max: 30 },
      { path: "chaos.buttonCaught", label: "Caught reward message" },
      { path: "chaos.easyButtonLabel", label: "Easy way out link" },
      { path: "chaos.verdict", label: "Final verdict", kind: "long" },
      { path: "chaos.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "balloons", title: "Balloon Pop", stage: "balloons",
    fields: [
      { path: "balloons.title", label: "Title" },
      { path: "balloons.hint", label: "Hint", kind: "long" },
      { path: "balloons.count", label: "Number of balloons", kind: "number", min: 1, max: 16 },
      { path: "balloons.messages", label: "Messages inside balloons (one per line)", kind: "list" },
      { path: "balloons.bombChance", label: "Fake bomb chance (%)", kind: "number", min: 0, max: 100 },
      { path: "balloons.bombLine", label: "Fake bomb message" },
      { path: "balloons.doneLine", label: "All popped message" },
      { path: "balloons.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "surprises", title: "Surprise Boxes", stage: "surprises",
    fields: [
      { path: "surprisesIntro.title", label: "Title" },
      { path: "surprisesIntro.hint", label: "Hint", kind: "long" },
      { path: "surprisesIntro.lockedHint", label: "Nudge if nothing opened" },
      { path: "surprisesIntro.allOpened", label: "All boxes opened message" },
      { path: "surprisesIntro.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "wheel", title: "Wheel", stage: "wheel",
    fields: [
      { path: "wheel.title", label: "Title" },
      { path: "wheel.hint", label: "Hint" },
      { path: "wheel.prizes", label: "Prizes (one per line, end each with an emoji)", kind: "list" },
      { path: "wheel.spinButton", label: "Spin button" },
      { path: "wheel.maxSpins", label: "Spins allowed", kind: "number", min: 1, max: 10 },
      { path: "wheel.outOfSpins", label: "Out of spins message" },
      { path: "wheel.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "knowMe", title: "Know-me Quiz", stage: "knowMe",
    fields: [
      { path: "knowMe.title", label: "Title" },
      { path: "knowMe.intro", label: "Intro", kind: "long" },
      { path: "knowMe.questions", label: "Questions — one per line: Question | *correct answer | wrong answer", kind: "list" },
      { path: "knowMe.rightLines", label: "Correct-answer reactions (one per line)", kind: "list" },
      { path: "knowMe.wrongLines", label: "Wrong-answer reactions (one per line)", kind: "list" },
      { path: "knowMe.resultTitle", label: "Result title ({score} and {total} work here)" },
      { path: "knowMe.resultBody", label: "Result message", kind: "long" },
      { path: "knowMe.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "songs", title: "Guess the Tune", stage: "songs",
    fields: [
      { path: "songs.title", label: "Title" },
      { path: "songs.hint", label: "Instructions", kind: "long" },
      { path: "songs.tunes", label: "Song names and note sequences — one per line: Song name | G4 A4 B4", kind: "list" },
      { path: "songs.playButton", label: "Play button" },
      { path: "songs.rightLine", label: "Correct-answer message" },
      { path: "songs.wrongLine", label: "Wrong-answer message" },
      { path: "songs.resultTitle", label: "Result title ({score} and {total} work here)" },
      { path: "songs.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "jigsaw", title: "Photo Puzzle", stage: "jigsaw",
    fields: [
      { path: "jigsaw.title", label: "Title" },
      { path: "jigsaw.hint", label: "Instructions", kind: "long" },
      { path: "jigsaw.photo", label: "Puzzle photo", kind: "photo" },
      { path: "jigsaw.size", label: "Puzzle grid size", kind: "number", min: 2, max: 5 },
      { path: "jigsaw.doneMessage", label: "Solved message", kind: "long" },
      { path: "jigsaw.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "wordSearch", title: "Word Search", stage: "wordSearch",
    fields: [
      { path: "wordSearch.title", label: "Title" },
      { path: "wordSearch.hint", label: "Instructions", kind: "long" },
      { path: "wordSearch.words", label: "Words to find (separate with |, commas, or new lines)" },
      { path: "wordSearch.size", label: "Grid size", kind: "number", min: 6, max: 12 },
      { path: "wordSearch.foundLine", label: "Found-word message" },
      { path: "wordSearch.doneLine", label: "All-found message" },
      { path: "wordSearch.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "scramble", title: "Scrambled Words", stage: "scramble",
    fields: [
      { path: "scramble.title", label: "Title" },
      { path: "scramble.hint", label: "Instructions", kind: "long" },
      { path: "scramble.words", label: "Words and hints — one per line: WORD | hint", kind: "list" },
      { path: "scramble.rightLines", label: "Correct-answer reactions (one per line)", kind: "list" },
      { path: "scramble.wrongLine", label: "Wrong-answer message" },
      { path: "scramble.doneLine", label: "Completed message" },
      { path: "scramble.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "cakeDecor", title: "Cake Decorating", stage: "cakeDecor",
    fields: [
      { path: "cakeDecor.title", label: "Title" },
      { path: "cakeDecor.hint", label: "Instructions", kind: "long" },
      { path: "cakeDecor.toppings", label: "Toppings (emojis)" },
      { path: "cakeDecor.doneButton", label: "Finish button" },
      { path: "cakeDecor.ratings", label: "Random cake reviews (one per line)", kind: "list" },
      { path: "cakeDecor.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "scratch", title: "Scratch Card", stage: "scratch",
    fields: [
      { path: "scratch.title", label: "Title" },
      { path: "scratch.hint", label: "Instructions", kind: "long" },
      { path: "scratch.message", label: "Hidden message", kind: "long" },
      { path: "scratch.reward", label: "Reward line", kind: "long" },
      { path: "scratch.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "treasure", title: "Treasure Hunt", stage: "treasure",
    fields: [
      { path: "treasure.title", label: "Title" },
      { path: "treasure.intro", label: "Intro", kind: "long" },
      { path: "treasure.clues", label: "Riddle, answer and optional hint — one per line: riddle | answer | hint", kind: "list" },
      { path: "treasure.checkButton", label: "Check-answer button" },
      { path: "treasure.wrongLine", label: "Wrong-answer message" },
      { path: "treasure.finalTitle", label: "Treasure title" },
      { path: "treasure.finalMessage", label: "Final surprise", kind: "long" },
      { path: "treasure.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "truthDare", title: "Truth or Dare", stage: "truthDare",
    fields: [
      { path: "truthDare.title", label: "Title" },
      { path: "truthDare.hint", label: "Instructions", kind: "long" },
      { path: "truthDare.truths", label: "Truth prompts (one per line)", kind: "list" },
      { path: "truthDare.dares", label: "Dare prompts (one per line)", kind: "list" },
      { path: "truthDare.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "meter", title: "Friendship Meter", stage: "meter",
    fields: [
      { path: "meter.title", label: "Title" },
      { path: "meter.intro", label: "Intro", kind: "long" },
      { path: "meter.nameA", label: "First name" },
      { path: "meter.nameB", label: "Second name" },
      { path: "meter.button", label: "Start button" },
      { path: "meter.steps", label: "Meter messages (one per line)", kind: "list" },
      { path: "meter.result", label: "Final result", kind: "long" },
      { path: "meter.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "vault", title: "Memory Locker", stage: "vault",
    fields: [
      { path: "vault.title", label: "Title" },
      { path: "vault.hint", label: "Instructions", kind: "long" },
      { path: "vault.photos", label: "Locker photos", kind: "photos", maxPhotos: 4 },
      { path: "vault.captions", label: "Photo captions (one per line)", kind: "list" },
      { path: "vault.lockedLine", label: "Locked-photo message" },
      { path: "vault.nextButton", label: "Continue button" },
    ],
  },
  {
    id: "finale", title: "Final Reveal", stage: "finale",
    fields: [
      { path: "finale.preTitle", label: "Small line above" },
      { path: "finale.title", label: "Big birthday heading" },
      { path: "finale.message", label: "Main message", kind: "long" },
      { path: "finale.signoff", label: "Sign-off (your name)" },
      { path: "finale.candles", label: "Candles to blow out (0 = none)", kind: "number", min: 0, max: 10 },
      { path: "finale.candleHint", label: "Candle hint" },
      { path: "finale.candlesDone", label: "All candles out message" },
      { path: "finale.achievements", label: "Random achievements (one per line)", kind: "list" },
      { path: "finale.jokeButton", label: "Joke button" },
      { path: "finale.jokes", label: "Jokes (one per line)", kind: "list" },
      { path: "finale.secretButton", label: "Secret message button" },
      { path: "finale.secretMessage", label: "Secret message (empty = hidden)", kind: "long" },
      { path: "finale.replayButton", label: "Replay button" },
      { path: "finale.songButton", label: "Birthday song button" },
    ],
  },
  {
    id: "layout", title: "Layout & Motion", stage: "opening",
    fields: [
      { path: "animation", label: "Animation intensity", kind: "select", options: ["chill", "normal", "pagal"] },
      { path: "particles", label: "Confetti amount", kind: "number", min: 0, max: 150 },
    ],
  },
  {
    id: "audio", title: "Audio & Effects", stage: "game",
    fields: [{ path: "soundDefaultOn", label: "Sound effects on by default (she can always mute; nothing plays until she taps)", kind: "bool" }],
  },
];

function gameText(k: "whack" | "memory" | "stacker"): Field[] {
  return [
    { path: `${k}.title`, label: "Title" },
    { path: `${k}.howTo`, label: "Instructions", kind: "long" },
    { path: `${k}.startButton`, label: "Start button" },
    { path: `${k}.winTitle`, label: "Win message" },
    { path: `${k}.loseTitle`, label: "Lose message" },
    { path: `${k}.nextButton`, label: "Continue button" },
    { path: `${k}.retryButton`, label: "Retry button" },
    { path: `${k}.skipButton`, label: "Skip game button" },
  ];
}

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
  const [fullPreviewPrelude, setFullPreviewPrelude] = useState(true);
  const [mode, setMode] = useState<"play" | "arrange">("play");
  const [selected, setSelected] = useState<string | null>(null);
  const [snap, setSnap] = useState(false);
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(!loaded.hasPassword);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "err"; msg?: string }>({ kind: "idle" });
  const [hasPw, setHasPw] = useState(loaded.hasPassword);

  const dirty = JSON.stringify(cfg) !== JSON.stringify(savedRef.current);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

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
        {fullPreviewPrelude
          ? <Prelude c={cfg} onComplete={() => setFullPreviewPrelude(false)} />
          : <Experience c={cfg} />}
        <button className="fixed bottom-3 left-3 z-[60] rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper shadow-lg" onClick={() => setFullPreview(false)}>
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
          <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => { setFullPreviewPrelude(true); setFullPreview(true); }}>▶ Preview Gift</button>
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
            {sec.fields.map((f) => <FieldInput key={f.path} f={f} value={getPath(cfg, f.path)} password={password} onChange={(v) => update(setPath(cfg, f.path, v))} />)}
            {section === "surprises" && <SurpriseEditor cfg={cfg} update={update} />}
            {section === "layout" && <LayoutPanel cfg={cfg} update={update} selected={selected} setSelected={setSelected} snap={snap} setSnap={setSnap} jump={(s) => { setPreviewStage(s); setMode("arrange"); }} />}
          </div>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="mb-2 flex items-center justify-center gap-2 text-sm">
            <button className={`rounded-full border px-3 py-1 font-semibold ${mode === "play" ? "bg-primary text-primary-foreground" : "bg-background"}`} onClick={() => setMode("play")}>🎮 Play</button>
            <button className={`rounded-full border px-3 py-1 font-semibold ${mode === "arrange" ? "bg-primary text-primary-foreground" : "bg-background"}`} onClick={() => { setMode("arrange"); setSection("layout"); }}>✋ Arrange</button>
            <select className="rounded-md border bg-background px-2 py-1" value={previewStage} onChange={(e) => setPreviewStage(e.target.value as Stage)}>
              {STAGE_ORDER.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div
            className="relative mx-auto h-[720px] w-[360px] max-w-full overflow-y-auto rounded-[2.5rem] border-[10px] border-foreground bg-background"
            style={{ transform: "translateZ(0)", ["--screen-h" as string]: "700px" }}
            onClickCapture={(e) => { if (mode === "arrange") { e.preventDefault(); e.stopPropagation(); } }}
          >
            {mode === "arrange" ? (
              <EditContext.Provider value={{ selected, select: setSelected, snap, commit: (id, p) => update({ ...cfg, layout: { ...cfg.layout, [id]: { ...layoutOf(cfg, id), ...p } } }) }}>
                <Experience key={"a" + previewStage} c={cfg} startAt={previewStage} editing />
              </EditContext.Provider>
            ) : section === "prelude" ? (
              <Prelude key="prelude-preview" c={cfg} onComplete={() => {}} embedded />
            ) : (
              <Experience key={previewStage} c={cfg} startAt={previewStage} editing />
            )}
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">{mode === "arrange" ? "Drag outlined objects. Switch to Play to tap through." : "Fully playable. Pick a stage above to jump."}</p>
        </div>
      </div>
    </div>
  );
}

function NumberInput({ f, value, onChange }: { f: Field; value: number; onChange: (v: number) => void }) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const min = f.min ?? 0, max = f.max ?? 9999;
  const n = Number(txt);
  const bad = txt === "" || Number.isNaN(n) || n < min || n > max;
  return (
    <>
      <input type="number" step="any" min={min} max={max} className={`w-full rounded-md border bg-background px-3 py-2 text-sm ${bad ? "border-destructive" : ""}`} value={txt}
        onChange={(e) => { setTxt(e.target.value); const v = Number(e.target.value); if (e.target.value !== "" && !Number.isNaN(v) && v >= min && v <= max) onChange(v); }}
        onBlur={() => bad && setTxt(String(value))} />
      {bad && <span className="mt-1 block text-xs text-destructive">Enter a number from {min} to {max}. Using {value} until fixed.</span>}
    </>
  );
}

function FieldInput({ f, value, password, onChange }: { f: Field; value: unknown; password: string; onChange: (v: unknown) => void }) {
  const base = "w-full rounded-md border bg-background px-3 py-2 text-sm";
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{f.label}</span>
      {f.kind === "long" ? <textarea className={base} rows={3} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
        : f.kind === "list" ? <textarea className={base} rows={5} value={((value as string[]) ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />
        : f.kind === "color" ? <input type="color" className="h-10 w-20 rounded border" value={String(value)} onChange={(e) => onChange(e.target.value)} />
        : f.kind === "date" ? <input type="date" className={base} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
        : f.kind === "photo" || f.kind === "photos" ? <PhotoField f={f} value={value} password={password} onChange={onChange} />
        : f.kind === "video" ? <VideoField value={value} password={password} onChange={onChange} />
        : f.kind === "number" ? <NumberInput f={f} value={Number(value)} onChange={onChange} />
        : f.kind === "bool" ? <input type="checkbox" className="h-5 w-5" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        : f.kind === "select" ? <select className={base} value={String(value)} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
        : <input className={base} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not prepare this photo.");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

function PhotoField({ f, value, password, onChange }: { f: Field; value: unknown; password: string; onChange: (v: unknown) => void }) {
  const multiple = f.kind === "photos";
  const current = multiple
    ? (Array.isArray(value) ? value.filter((x): x is string => typeof x === "string" && !!x) : [])
    : (typeof value === "string" && value ? [value] : []);
  const limit = multiple ? f.maxPhotos ?? 8 : 1;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []).slice(0, multiple ? Math.max(0, limit - current.length) : 1);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (password.length < 4) {
      setMessage("Enter your creator password above first (at least 4 characters).");
      return;
    }

    setBusy(true);
    setMessage("");
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        const dataUrl = await preparePhoto(file);
        const result = await uploadPhoto({ data: { password, dataUrl } });
        uploaded.push(result.url);
      }
      setMessage("Photo uploaded. Save changes to keep it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Photo upload failed. Try again.");
    } finally {
      if (uploaded.length) onChange(multiple ? [...current, ...uploaded].slice(0, limit) : uploaded[0] ?? "");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy || (multiple && current.length >= limit)} onChange={upload} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-2 file:font-semibold disabled:opacity-50" />
      <p className="text-xs text-muted-foreground">JPG, PNG, or WebP. Photos are resized before upload. Enter the creator password above.</p>
      {current.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {current.map((url, index) => (
            <div key={`${url}-${index}`} className="relative overflow-hidden rounded-md border bg-muted">
              <img src={url} alt={`Photo ${index + 1}`} className="h-24 w-full object-cover" />
              <button type="button" aria-label={`Remove photo ${index + 1}`} className="absolute right-1 top-1 rounded-full border bg-background px-2 font-bold" onClick={() => onChange(multiple ? current.filter((_, i) => i !== index) : "")}>×</button>
            </div>
          ))}
        </div>
      )}
      {busy && <p className="text-sm font-semibold">Uploading photo…</p>}
      {message && <p role="status" className="text-sm font-semibold text-muted-foreground">{message}</p>}
    </div>
  );
}

function VideoField({ value, password, onChange }: { value: unknown; password: string; onChange: (v: unknown) => void }) {
  const url = typeof value === "string" ? value : "";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (password.length < 4) {
      setMessage("Enter your creator password above first (at least 4 characters).");
      return;
    }
    if (!isAllowedPreludeVideo(file.type, file.size)) {
      setMessage("Choose an MP4 or WebM video up to 50 MB.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const signed = await createPreludeVideoUpload({ data: { password, contentType: file.type, size: file.size } });
      const { error } = await supabase.storage.from("gift-photos").uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type });
      if (error) throw error;
      onChange(signed.url);
      setMessage("Video uploaded. Save changes to keep it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Video upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <input type="file" accept="video/mp4,video/webm" disabled={busy} onChange={upload} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-2 file:font-semibold disabled:opacity-50" />
      <p className="text-xs text-muted-foreground">MP4 or WebM, portrait format recommended, up to 50 MB. Enter the creator password above.</p>
      {url && (
        <div className="max-w-[13rem] space-y-2">
          <video controls playsInline preload="metadata" src={url} className="aspect-[9/16] max-h-80 w-auto max-w-full rounded-md border bg-muted object-contain" />
          <button type="button" className="rounded-md border px-2 py-1 text-sm" onClick={() => onChange("")}>Remove video</button>
        </div>
      )}
      {busy && <p className="text-sm font-semibold">Uploading video…</p>}
      {message && <p role="status" className="text-sm font-semibold text-muted-foreground">{message}</p>}
    </div>
  );
}

function LayoutPanel({ cfg, update, selected, setSelected, snap, setSnap, jump }: {
  cfg: GiftConfig; update: (c: GiftConfig) => void; selected: string | null; setSelected: (s: string) => void; snap: boolean; setSnap: (b: boolean) => void; jump: (s: Stage) => void;
}) {
  const it = selected ? layoutOf(cfg, selected) : null;
  const patch = (p: Partial<LayoutItem>) => selected && update({ ...cfg, layout: { ...cfg.layout, [selected]: { ...layoutOf(cfg, selected), ...p } } });
  const slider = (k: keyof LayoutItem, label: string, min: number, max: number, step: number) => it && (
    <label className="block text-sm">
      <span className="flex justify-between font-semibold"><span>{label}</span><span>{Number(it[k]).toFixed(step < 1 ? 2 : 0)}</span></span>
      <input type="range" className="w-full" min={min} max={max} step={step} value={Number(it[k])} disabled={!!it.locked && (k === "x" || k === "y")} onChange={(e) => patch({ [k]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div className="space-y-3 border-t pt-4">
      <p className="text-sm text-muted-foreground">Switch the preview to <b>✋ Arrange</b>, then click any outlined object and drag it. Buttons don't fire while arranging. Positions are relative to the phone width, so they scale on every screen.</p>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap to grid</label>
      <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={selected ?? ""} onChange={(e) => { setSelected(e.target.value); const m = MOVABLES.find((x) => x.id === e.target.value); if (m) jump(m.stage); }}>
        <option value="" disabled>Choose an object…</option>
        {MOVABLES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
      {it && (
        <div className="space-y-2 rounded-lg border p-3">
          {slider("x", "Horizontal", -50, 50, 0.5)}
          {slider("y", "Vertical", -80, 80, 0.5)}
          {slider("scale", "Size", 0.3, 2.5, 0.05)}
          {slider("rot", "Rotation", -180, 180, 1)}
          <div className="flex flex-wrap gap-2 pt-1 text-sm">
            <button className="rounded-md border px-2 py-1" onClick={() => patch({ x: 0 })}>⇔ Center</button>
            <button className="rounded-md border px-2 py-1" onClick={() => patch({ locked: !it.locked })}>{it.locked ? "🔓 Unlock" : "🔒 Lock position"}</button>
            <button className="rounded-md border px-2 py-1" onClick={() => patch({ z: it.z + 1 })}>⬆ Bring forward</button>
            <button className="rounded-md border px-2 py-1" onClick={() => patch({ z: it.z - 1 })}>⬇ Send backward</button>
            <button className="rounded-md border px-2 py-1" onClick={() => { const l = { ...cfg.layout }; delete l[selected!]; update({ ...cfg, layout: l }); }}>↺ Reset this</button>
          </div>
        </div>
      )}
      <button className="rounded-md border px-3 py-1.5 text-sm text-destructive" onClick={() => confirm("Put every object back to its original spot?") && update({ ...cfg, layout: {} })}>Restore original layout</button>
    </div>
  );
}

function SurpriseEditor({ cfg, update }: { cfg: GiftConfig; update: (c: GiftConfig) => void }) {
  const set = (list: GiftConfig["surprises"]) => update({ ...cfg, surprises: list });
  const list = cfg.surprises;
  const edit = (id: string, p: Partial<Surprise>) => set(list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-3 border-t pt-4">
      <p className="font-semibold">Surprise boxes (order = order shown)</p>
      {list.map((s, i) => (
        <div key={s.id} className="space-y-2 rounded-lg border p-3">
          <div className="flex gap-2">
            <input className="w-14 rounded-md border px-2 py-1 text-center" value={s.emoji} onChange={(e) => edit(s.id, { emoji: e.target.value })} />
            <input className="flex-1 rounded-md border px-2 py-1" value={s.label} onChange={(e) => edit(s.id, { label: e.target.value })} />
            <select className="rounded-md border px-2 py-1 text-sm" value={s.anim ?? "pop"} onChange={(e) => edit(s.id, { anim: e.target.value as BoxAnim })}>
              {["pop", "spin", "shake", "flip"].map((a) => <option key={a}>{a}</option>)}
            </select>
          </div>
          <textarea className="w-full rounded-md border px-2 py-1 text-sm" rows={2} value={s.message} onChange={(e) => edit(s.id, { message: e.target.value })} />
          <input className="w-full rounded-md border px-2 py-1 text-sm" placeholder="Optional hidden reward / achievement" value={s.reward ?? ""} onChange={(e) => edit(s.id, { reward: e.target.value })} />
          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="checkbox" checked={s.visible} onChange={(e) => edit(s.id, { visible: e.target.checked })} /> Visible</label>
            <button disabled={i === 0} className="underline disabled:opacity-30" onClick={() => { const l = [...list]; const t = l[i]; l[i] = l[i - 1]!; l[i - 1] = t!; set(l); }}>↑ Up</button>
            <button disabled={i === list.length - 1} className="underline disabled:opacity-30" onClick={() => { const l = [...list]; const t = l[i]; l[i] = l[i + 1]!; l[i + 1] = t!; set(l); }}>↓ Down</button>
            <button className="underline" onClick={() => { const l = [...list]; l.splice(i + 1, 0, { ...s, id: "s" + Date.now(), label: s.label + " (copy)" }); set(l); }}>Duplicate</button>
            <button className="text-destructive underline" onClick={() => confirm("Delete this box?") && set(list.filter((x) => x.id !== s.id))}>Delete</button>
          </div>
        </div>
      ))}
      <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => set([...list, { id: "s" + Date.now(), emoji: "🎀", label: "Naya dabba", message: "[Apna message likho]", visible: true, anim: "pop" }])}>+ Add surprise box</button>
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
