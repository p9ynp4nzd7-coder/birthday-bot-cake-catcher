export type Surprise = { id: string; emoji: string; label: string; message: string; visible: boolean };

export type GiftConfig = {
  name: string;
  nickname: string;
  theme: {
    pop: string; // main fun color
    sun: string; // secondary
    ink: string; // dark text
    paper: string; // light bg
    finale: string; // finale bg
    font: "Bricolage Grotesque" | "Baloo 2" | "Fredoka" | "Caveat";
  };
  animation: "chill" | "normal" | "pagal";
  showChaos: boolean;
  showSurprises: boolean;
  opening: { alert: string; title: string; body: string; button: string };
  game: {
    title: string;
    howTo: string;
    startButton: string;
    target: number;
    seconds: number;
    speed: "aasaan" | "normal" | "tough";
    goodItems: string;
    badItems: string;
    goodReaction: string;
    badReaction: string;
    winTitle: string;
    loseTitle: string;
    nextButton: string;
    retryButton: string;
  };
  chaos: {
    character: string;
    intro: string;
    complaints: string[];
    buttonLabel: string;
    buttonDodges: string[];
    verdict: string;
    nextButton: string;
  };
  surprisesIntro: { title: string; hint: string; nextButton: string; lockedHint: string };
  surprises: Surprise[];
  finale: {
    preTitle: string;
    title: string;
    message: string;
    signoff: string;
    lastButton: string;
    lastMessage: string;
    replayButton: string;
  };
};

export const DEFAULT_CONFIG: GiftConfig = {
  name: "[Uska Naam]",
  nickname: "[Nickname]",
  theme: {
    pop: "#ff4f8b",
    sun: "#ffd23f",
    ink: "#1e1530",
    paper: "#fff6e9",
    finale: "#2b1747",
    font: "Bricolage Grotesque",
  },
  animation: "normal",
  showChaos: true,
  showSurprises: true,
  opening: {
    alert: "⚠️ BIRTHDAY SYSTEM MEIN GADBAD ⚠️",
    title: "Arey ruko ruko! {nickname} detect hui hai 🚨",
    body: "Hamare system ke hisaab se aaj koi zaroorat se zyada special ho gaya hai. Itna special ki machine hi hang ho gayi 😭 Mission shuru karein?",
    button: "Haan, mission shuru karo 🚀",
  },
  game: {
    title: "Mission 1: Cake bachao 🎂",
    howTo: "Neeche wali plate ko ungli se left-right ghumao. Cake, gift aur ladoo pakdo. Karela 🥒 aur mirchi 🌶️ se bachna!",
    startButton: "Chalo khelte hain 🎮",
    target: 12,
    seconds: 30,
    speed: "normal",
    goodItems: "🎂🎁🍩🧁🍫🎈",
    badItems: "🥒🌶️🧅",
    goodReaction: "Waah! 😍|Pakad liya!|Ekdum pro 😎|Oye hoye!|Kya baat hai 🔥",
    badReaction: "Chhee karela 🤢|Arey mirchi! 🥵|Ye kya kha liya 😭",
    winTitle: "Tum toh champion nikli! 🏆",
    loseTitle: "Score thoda kam hai... par koi baat nahi, birthday girl ke liye sab maaf 😌",
    nextButton: "Aage chalo ➡️",
    retryButton: "Ek baar aur 🔁",
  },
  chaos: {
    character: "🐸",
    intro: "Ruko! Main hoon Mendak Ji, Birthday Department ka head. Mujhe complaint karni hai 😤",
    complaints: [
      "Pehli complaint: tum itna cute kyun ho? Department ka budget khatam ho gaya 😑",
      "Doosri complaint: tumhari smile se mera chashma toot gaya 🤓💥",
      "Teesri complaint: mujhe kisi ne cake nahi diya. Ye injustice hai 😭",
    ],
    buttonLabel: "Complaint khatam karo 🙏",
    buttonDodges: ["Na na na 🙅", "Pakad ke dikhao 😜", "Itni jaldi kya hai?", "Accha theek hai... ek baar aur 👀"],
    verdict: "Final faisla: Case dismiss. Tum guilty ho... bahut zyada special hone ki 💅",
    nextButton: "Faisla manzoor ✅",
  },
  surprisesIntro: {
    title: "Kuch chhupe hue surprises 👀",
    hint: "Har dabbe ko tap karke kholo. Saare khulenge tabhi aage jaa paogi... jhoot, aage toh kabhi bhi jaa sakti ho 😂",
    nextButton: "Ab asli surprise 🎉",
    lockedHint: "Ek dabba toh kholo kam se kam 🥺",
  },
  surprises: [
    { id: "s1", emoji: "🎁", label: "Dabba 1", message: "[Yahan ek funny compliment likho — jaise: tum itni smart ho ki Google bhi tumse puchta hai 🤓]", visible: true },
    { id: "s2", emoji: "📦", label: "Dabba 2", message: "[Yahan koi inside joke likho jo sirf tum dono samjho 😂]", visible: true },
    { id: "s3", emoji: "💌", label: "Dabba 3", message: "[Yahan ek pyaari si baat likho jo tumhe uske baare mein sabse achhi lagti hai ❤️]", visible: true },
    { id: "s4", emoji: "🥚", label: "Rahasya ande", message: "[Secret message! Kuch aisa likho jo use hasaa de 🤭]", visible: true },
  ],
  finale: {
    preTitle: "Accha suno... ab thoda serious 🤫",
    title: "Happy Birthday, {name}! 🎂",
    message: "Ye saari pagalpanti sirf isliye thi taaki tum thoda sa muskurao. Tum jaisi ho, waisi hi bahut khaas ho. Bhagwan kare tumhara ye saal hasi, pyaar aur dher saare cake se bhara ho ❤️",
    signoff: "— [Tumhara naam] 💛",
    lastButton: "Ek last surprise? ❤️",
    lastMessage: "Tum meri life ka sabse pyaara 'bug' ho jise main kabhi fix nahi karna chahta 🐞❤️",
    replayButton: "Shuru se dekho 🔁",
  },
};

export function mergeConfig(raw: unknown): GiftConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<GiftConfig>;
  const d = DEFAULT_CONFIG;
  return {
    ...d,
    ...r,
    theme: { ...d.theme, ...(r.theme ?? {}) },
    opening: { ...d.opening, ...(r.opening ?? {}) },
    game: { ...d.game, ...(r.game ?? {}) },
    chaos: { ...d.chaos, ...(r.chaos ?? {}) },
    surprisesIntro: { ...d.surprisesIntro, ...(r.surprisesIntro ?? {}) },
    finale: { ...d.finale, ...(r.finale ?? {}) },
    surprises: Array.isArray(r.surprises) ? r.surprises : d.surprises,
  };
}

export function fill(text: string, c: GiftConfig) {
  return text.replaceAll("{name}", c.name).replaceAll("{nickname}", c.nickname);
}
