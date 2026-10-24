export type BoxAnim = "pop" | "spin" | "shake" | "flip";
export type Surprise = { id: string; emoji: string; label: string; message: string; visible: boolean; anim?: BoxAnim; reward?: string };
export type LayoutItem = { x: number; y: number; scale: number; rot: number; z: number; speed: number; locked?: boolean };
export type Difficulty = "easy" | "normal" | "hard" | "custom";

export type GiftConfig = {
  name: string;
  nickname: string;
  theme: {
    pop: string; // buttons / main
    sun: string; // yellow accent
    ink: string; // text + outlines
    paper: string; // light bg
    finale: string; // finale bg
    accent: string; // teal accent
    font: "Bricolage Grotesque" | "Baloo 2" | "Fredoka" | "Caveat";
    textSize: number; // %
  };
  animation: "chill" | "normal" | "pagal";
  particles: number;
  soundDefaultOn: boolean;
  showChaos: boolean;
  showSurprises: boolean;
  opening: {
    alert: string;
    errorTitle: string;
    errorReason: string;
    robotLines: string[];
    fixButton: string;
    fixReplies: string[];
    ignoreButton: string;
    skipButton: string;
    loadingText: string;
    loadingMs: number;
    typingSpeed: number;
    title: string;
    body: string;
    button: string;
  };
  game: {
    title: string;
    howTo: string;
    startButton: string;
    difficulty: Difficulty;
    target: number;
    seconds: number;
    lives: number;
    spawnEvery: number; // frames between spawns (custom)
    fallSpeed: number; // custom
    rampPer10s: number; // % faster every 10s
    pointsGood: number;
    penaltyBad: number;
    comboEvery: number;
    powerups: boolean;
    goodItems: string;
    badItems: string;
    goodReaction: string;
    badReaction: string;
    winTitle: string;
    loseTitle: string;
    nextButton: string;
    retryButton: string;
    skipButton: string;
  };
  chaos: {
    title: string;
    character: string;
    intro: string;
    complaints: string[];
    tapReactions: string[];
    rareLines: string[];
    rareChance: number; // %
    bossEnabled: boolean;
    bossTitle: string;
    bossTaps: number;
    bossSeconds: number;
    bossWin: string;
    bossLose: string;
    buttonLabel: string;
    buttonDodges: string[];
    buttonAttempts: number;
    buttonCaught: string;
    easyButtonLabel: string;
    verdict: string;
    nextButton: string;
  };
  surprisesIntro: { title: string; hint: string; nextButton: string; lockedHint: string; allOpened: string };
  surprises: Surprise[];
  finale: {
    preTitle: string;
    title: string;
    message: string;
    signoff: string;
    candles: number;
    candleHint: string;
    candlesDone: string;
    achievements: string[];
    jokeButton: string;
    jokes: string[];
    secretButton: string;
    secretMessage: string;
    replayButton: string;
  };
  quiz: { title: string; intro: string; questions: string[]; reactions: string[]; resultTitle: string; resultBody: string; nextButton: string };
  balloons: { title: string; hint: string; count: number; messages: string[]; bombChance: number; bombLine: string; doneLine: string; nextButton: string };
  wheel: { title: string; hint: string; prizes: string[]; spinButton: string; maxSpins: number; outOfSpins: string; nextButton: string };
  whack: MiniGameText & {
    seconds: number;
    target: number;
    lives: number;
    upTime: number; // ms a target stays up
    hitItems: string; // tap these
    avoidItems: string; // never tap these
    bonusItem: string;
    hitLines: string;
    avoidLines: string;
    twistLine: string;
  };
  memory: MiniGameText & {
    pairs: string; // emojis, one per pair
    seconds: number;
    jokers: boolean;
    jokerLine: string;
    matchLines: string;
    missLines: string;
  };
  stacker: MiniGameText & {
    target: number;
    lives: number;
    speed: number;
    perfectLines: string;
    trimLines: string;
    missLines: string;
    twistLine: string;
  };
  showQuiz: boolean;
  showBalloons: boolean;
  showWheel: boolean;
  showWhack: boolean;
  showMemory: boolean;
  showStacker: boolean;
  layout: Record<string, Partial<LayoutItem>>;
};

export type MiniGameText = { title: string; howTo: string; startButton: string; winTitle: string; loseTitle: string; nextButton: string; retryButton: string; skipButton: string };

export type StageId = "opening" | "game" | "quiz" | "whack" | "chaos" | "memory" | "balloons" | "surprises" | "stacker" | "wheel" | "finale";

/** Fixed play order. Optional stages are hidden via their show* flag. */
export const STAGE_ORDER: StageId[] = ["opening", "game", "quiz", "whack", "chaos", "memory", "balloons", "surprises", "stacker", "wheel", "finale"];
const SHOW_FLAG: Partial<Record<StageId, keyof GiftConfig>> = {
  quiz: "showQuiz",
  whack: "showWhack",
  chaos: "showChaos",
  memory: "showMemory",
  balloons: "showBalloons",
  surprises: "showSurprises",
  stacker: "showStacker",
  wheel: "showWheel",
};
export const visibleStages = (c: GiftConfig) => STAGE_ORDER.filter((s) => !SHOW_FLAG[s] || c[SHOW_FLAG[s]!] !== false);

export const MOVABLES: { id: string; label: string; stage: StageId }[] = [
  { id: "opening.robot", label: "Robot", stage: "opening" },
  { id: "opening.error", label: "Error box", stage: "opening" },
  { id: "opening.buttons", label: "Opening buttons", stage: "opening" },
  { id: "opening.heading", label: "Opening heading", stage: "opening" },
  { id: "game.title", label: "Game title", stage: "game" },
  { id: "quiz.title", label: "Quiz heading", stage: "quiz" },
  { id: "whack.title", label: "Karela Maaro heading", stage: "whack" },
  { id: "memory.title", label: "Jodi Milao heading", stage: "memory" },
  { id: "stacker.title", label: "Cake Tower heading", stage: "stacker" },
  { id: "balloons.title", label: "Balloon heading", stage: "balloons" },
  { id: "balloons.field", label: "Balloon area", stage: "balloons" },
  { id: "wheel.title", label: "Wheel heading", stage: "wheel" },
  { id: "wheel.wheel", label: "Wheel", stage: "wheel" },
  { id: "chaos.frog", label: "Cat", stage: "chaos" },
  { id: "chaos.bubble", label: "Cat speech bubble", stage: "chaos" },
  { id: "chaos.runaway", label: "Runaway button area", stage: "chaos" },
  { id: "surprises.title", label: "Boxes heading", stage: "surprises" },
  { id: "surprises.grid", label: "Surprise boxes", stage: "surprises" },
  { id: "finale.heading", label: "Birthday heading", stage: "finale" },
  { id: "finale.cake", label: "Cake", stage: "finale" },
  { id: "finale.balloons", label: "Balloons", stage: "finale" },
  { id: "finale.stars", label: "Stars", stage: "finale" },
  { id: "finale.buttons", label: "Finale buttons", stage: "finale" },
];

export const LAYOUT_DEFAULT: LayoutItem = { x: 0, y: 0, scale: 1, rot: 0, z: 0, speed: 1 };
export const layoutOf = (c: GiftConfig, id: string): LayoutItem => ({ ...LAYOUT_DEFAULT, ...(c.layout?.[id] ?? {}) });

export const DEFAULT_CONFIG: GiftConfig = {
  name: "[Uska Naam]",
  nickname: "[Nickname]",
  theme: {
    pop: "#2f6bff",
    sun: "#ffc93c",
    ink: "#1b1b3a",
    paper: "#fff8ec",
    finale: "#5b2bd1",
    accent: "#14b8a6",
    font: "Bricolage Grotesque",
    textSize: 100,
  },
  animation: "normal",
  particles: 40,
  soundDefaultOn: false,
  showChaos: true,
  showSurprises: true,
  opening: {
    alert: "⚠️ BIRTHDAY.EXE HAS STOPPED WORKING ⚠️",
    errorTitle: "Fatal Error 0xCAKE",
    errorReason: "Reason: {nickname} ki birthday energy government ki recommended limit se zyada ho gayi hai. (Ye ek nakli error hai, ghabrao mat 😌)",
    robotLines: [
      "System hang ho gaya. Birthday energy handle nahi ho rahi.",
      "Error 404: Cake ka budget not found.",
      "Mujhe tap karna band karo, main already underpaid hoon.",
      "Arre yaar, robot hoon. Free ka technician nahi!",
      "Meri warranty kal hi khatam hui thi. Perfect timing.",
      "Beep boop. Matlab: chhodo mujhe.",
      "Maine ChatGPT se poocha. Usne bhi bola 'birthday handle nahi hoga'.",
      "Mera RAM 2GB hai aur tumhari energy 200GB. Kaise chalega?",
      "Ek aur tap aur main Windows update chala dunga. 47 minute ka. 😈",
    ],
    fixButton: "🔧 System fix karo",
    fixReplies: [
      "Restart kar raha hoon... 🔄",
      "Restart fail. Maine power button ko bhi try kiya. Usne mana kar diya.",
      "System repair failed. Technician ne birthday ki chhutti le li. 🏖️",
    ],
    ignoreButton: "Error ignore karo, aage badho ➡️",
    skipButton: "Intro skip ⏭",
    loadingText: "Birthday mode load ho raha hai... samose garam ho rahe hain 🥟",
    loadingMs: 2200,
    typingSpeed: 28,
    title: "Mission detected: {name} ka birthday 🚨",
    body: "Aaj ke din ke liye kuch bahut zaroori tasks hain: cake bachana, karele peetna, ek nakhrebaaz billi ko manana, cake ki building banana aur kuch suspicious dabbe kholna. Ready?",
    button: "Haan, mission shuru karo 🚀",
  },
  game: {
    title: "Cake bachao 🎂",
    howTo: "Plate ko ungli se left-right ghumao (ya arrow keys / A-D). Cake, gifts, coins pakdo. Karela 🥒, mirchi 🌶️, homework 📚 aur alarm ⏰ se bachna! 🛡️ shield, 🐢 slow-mo aur 🧲 magnet bonus hain.",
    startButton: "Chalo khelte hain 🎮",
    difficulty: "normal",
    target: 20,
    seconds: 35,
    lives: 3,
    spawnEvery: 40,
    fallSpeed: 0.85,
    rampPer10s: 12,
    pointsGood: 1,
    penaltyBad: 1,
    comboEvery: 5,
    powerups: true,
    goodItems: "🎂🍫🎁🎈🪙🥳🧁",
    badItems: "🥒🌶️📚⏰",
    goodReaction: "Waah! 😎|Pakad liya!|Ekdum pro|Oye hoye!|Kya catch hai 🔥|Samosa-level skills",
    badReaction: "Karela detected. Ye birthday hai ya punishment simulator? 🤢|Arey mirchi! 🥵|Homework?! Aaj?! 😭|Alarm ne neend tod di ⏰",
    winTitle: "Achievement unlocked: Cake Rescue Specialist 🏆",
    loseTitle: "Score thoda kam hai... par birthday hai, sab maaf 😌",
    nextButton: "Aage chalo ➡️",
    retryButton: "Ek baar aur 🔁",
    skipButton: "Game skip ⏭",
  },
  chaos: {
    title: "Billu Billi ki adalat 🐱⚖️",
    character: "🐱",
    intro: "Meow! Main hoon Billu Billi, Birthday Complaint Department ki head. Meri complaints suno 😾",
    complaints: [
      "Main cute billi hoon, customer-care executive nahi! 😼",
      "Meri complaint abhi tak pending kyun hai?",
      "Cake sabko mila. Mujhe kya mila? Emotional damage! 😭",
      "Complaint number 404: Justice not found.",
      "Kisi ne mujhe party ka invite nahi bheja. Main sofa pe akeli thi 🛋️",
      "Mera doodh ka katora khaali kyun hai? FIR hogi. 🥛🚓",
      "Mera favourite dabba kisne phenka? Main usme baithti thi 📦",
      "Main 3 ghante se line mein hoon. Token number 420. 🎫",
    ],
    tapReactions: ["Oye! Tap mat karo, main sensitive hoon 😤", "Ek aur tap = ek aur complaint 📝", "Meow. Matlab: bas karo 😾", "Main HR ko bataungi 🐱📞", "Meri lawyer bhi billi hai. Wo bhi gussa hai ⚖️", "Tap karna hai toh ₹10 lagenge. UPI chalega 📱"],
    rareLines: ["SECRET: Main asal mein sher nahi hoon. Bas ek choti billi hoon jise cake chahiye 🎂🐾", "Hidden achievement: Cat Whisperer 🏅"],
    rareChance: 8,
    bossEnabled: true,
    bossTitle: "MINI BOSS: Billu Billi ka gussa! Jaldi tap karke pet karo aur shaant karo 💥🐾",
    bossTaps: 15,
    bossSeconds: 8,
    bossWin: "Theek hai theek hai, main shaant hoon. Purr purr... tum jeet gaye 😽",
    bossLose: "Haha, main abhi bhi gusse mein hoon. Par chalo, jaane deti hoon 😼",
    buttonLabel: "Complaint close karo 🙏",
    buttonDodges: ["Pakad ke dikha 😜", "Nice try, human.", "Lagta hai practice chahiye.", "Itni jaldi kya hai?", "Uff, thak gayi main bhi... nap time 😴"],
    buttonAttempts: 5,
    buttonCaught: "Okay, pakad liya. Khush? Reward: ek imaginary samosa 🥟",
    easyButtonLabel: "Main thak gayi, seedha close karo",
    verdict: "Final faisla: Case dismiss. {name} guilty hai... birthday pe itna maza karne ki 🔨",
    nextButton: "Faisla manzoor ✅",
  },
  surprisesIntro: {
    title: "Suspicious dabbe 👀",
    hint: "Har dabbe ko tap karke kholo. Saare kholne zaroori nahi... par khologe toh maza aayega 😏",
    nextButton: "Final reveal 🎉",
    lockedHint: "Ek dabba toh kholo kam se kam 🥺",
    allOpened: "Saare dabbe khul gaye! Achievement: Professional Unboxer 📦🏆",
  },
  surprises: [
    { id: "s1", emoji: "🎁", label: "Dabba 1", message: "Achievement unlocked: Birthday Legend 🏅", visible: true, anim: "pop" },
    { id: "s2", emoji: "📦", label: "Dabba 2", message: "Reward: One imaginary samosa 🥟 (calorie-free)", visible: true, anim: "spin" },
    { id: "s3", emoji: "🧰", label: "Dabba 3", message: "Secret mission: Agle 5 second kuch mat karo. ...Shabaash, mission complete 🫡", visible: true, anim: "shake" },
    { id: "s4", emoji: "🗃️", label: "Dabba 4", message: "Congratulations! You are now certified in Birthday Management 📜", visible: true, anim: "flip" },
    { id: "s5", emoji: "🥚", label: "Rahasya anda", message: "Is box mein kuch nahi hai. Seriously. Next wala kholo. 🙃", visible: true, anim: "pop" },
    { id: "s6", emoji: "✉️", label: "Personal note", message: "[Yahan apni taraf se ek funny baat likho jo use hasaa de 😂]", visible: true, anim: "flip" },
  ],
  finale: {
    preTitle: "Ruko ruko... system theek ho gaya! 🛠️",
    title: "HAPPY BIRTHDAY, YOU ABSOLUTE LEGEND! 🎉",
    message:
      "Congratulations {name}! Tumne survive kiya:\n✓ Ek toota hua robot\n✓ Ek nakhrebaaz billi\n✓ Kai karela attacks (aur unki pitaai 🔨)\n✓ Ek cheating Joker card 🃏\n✓ Ek tedhi cake building 🏗️\n✓ Ek button jise bhaagne ki bimari hai\n\nTumhare rewards:\n🎟️ Unlimited birthday excuses\n🎂 Imaginary cake\n📈 Ek saal ka extra experience\n\nHave an awesome birthday! 🥳",
    signoff: "— [Tumhara naam] 😎",
    candles: 5,
    candleHint: "Mombattiyon ko tap karke bujhao 🕯️",
    candlesDone: "Wish register ho gayi! Processing time: 3-5 working days 📨",
    achievements: [
      "Achievement unlocked: Officially one year more experienced 📈",
      "Congratulations! You have won one imaginary samosa 🥟",
      "Achievement: Survived Billu Billi 🐱",
      "Achievement: Karela Dodger Level 99 🥒",
      "Achievement: Cake Tower Engineer 🏗️",
      "Achievement: Memory of an elephant (ya goldfish, jo bhi) 🐘",
    ],
    jokeButton: "Ek aur bakchodi? 😂",
    jokes: [
      "Robot ne resign kar diya. Notice period: 0 seconds. 🤖📤",
      "Breaking news: Billu Billi ko finally cake mil gaya. Wo ab bhi complaint kar rahi hai 🐱",
      "Secret achievement: Tumne itna button dabaya ki button ko therapy chahiye 🛋️",
      "Age is just a number. Aur tumhara number... chalo chhodo 😂",
      "Fun fact: Karela ne tumse maafi maangi hai. 🥒🙏",
      "Cake tower ke architect ne bola: 'Building tedhi hai par emotions seedhe hain.' 🏗️",
      "Robot ne memory game khela. Hara. Ab bolta hai 'mujhe yaad nahi'. 🤖",
      "Breaking news: Wheel ab bhi ghoom raha hai. Usse chakkar aa rahe hain 🎡😵",
      "Doctor ne bola zyada cake mat khao. Humne doctor ko cake de diya. Problem solved 🎂",
    ],
    secretButton: "🤫 Secret message",
    secretMessage: "[Optional: yahan ek dosti wala secret message likho. Khaali chhodo toh button nahi dikhega.]",
    replayButton: "Shuru se dekho 🔁",
  },
  quiz: {
    title: "Birthday IQ Test 🧠",
    intro: "Ek bahut hi serious exam. Galat jawab dene par koi saza nahi... sirf thodi si sharam 😌",
    questions: [
      "Birthday pe sabse zaroori cheez kya hai? | Cake 🎂 | Aur cake 🍰 | Doosre ka cake 🧁 | Sab ka cake 🎂🎂",
      "Agar karela birthday pe aaye toh kya karein? | Bhaga do 🏃 | Billi ko de do 🐱 | Ignore 🙈 | Police bulao 🚓",
      "Robot ne system kyun crash kiya? | Birthday energy ⚡ | Salary nahi mili 💸 | Bore ho gaya 😴 | Sab upar wale 🤷",
      "Ek saal aur bade hone ka matlab? | +1 experience 📈 | +1 candle 🕯️ | +1 excuse 🎟️ | +1 samosa 🥟",
      "Billu Billi ki favourite cheez? | Complaint karna 📝 | Cake churana 🎂 | Khaali dabba 📦 | Sab kuch 🐱",
      "Birthday pe diet ka kya status hai? | Kal se 🙃 | Agle saal se 📅 | Diet kya hoti hai? 🤔 | Cake hi diet hai 🎂",
    ],
    reactions: ["Sahi jawab! Waise koi galat jawab tha hi nahi 😎", "Bilkul sahi! +10 IQ points 🧠", "Examiner impressed hai 🤓", "Ye jawab history mein likha jayega 📜", "Hmm... chalo maan lete hain ✅"],
    resultTitle: "Result: {score}/{total} — Certified Birthday Genius 🎓",
    resultBody: "Examiner ne paper check kiya aur bola: 'Itna confident jawab maine kabhi nahi dekha.' Certificate courier se aayega (kabhi nahi) 📬",
    nextButton: "Agla mission ➡️",
  },
  balloons: {
    title: "Balloon Bhaukaal 🎈",
    hint: "Saare balloons phodo! Har balloon mein kuch na kuch hai. Kuch mein... dhamaka 💣",
    count: 9,
    messages: [
      "Pop! Tumhe mila: 1 free nap coupon 😴",
      "Pop! Ye balloon khaali tha. Bilkul tumhare Monday ki tarah.",
      "Pop! Fact: Balloons ko bhi birthday pe phoota jana pasand hai 🎈",
      "Pop! Reward: 5 minute ki extra neend ⏰",
      "Pop! Andar se ek chhota sa 'Happy Birthday' nikla 🥳",
      "Pop! Samose ki khushboo aayi 🥟",
      "Pop! Ye balloon billi ne bheja tha. Usne bola meow-sorry 🐱",
      "Pop! Coupon: Aaj koi bhi kaam 'kal' pe daal sakte ho 📅",
      "Pop! Robot ne andar se bola: 'Mujhe bhi le chalo' 🤖",
    ],
    bombChance: 15,
    bombLine: "💥 BOOM! Ye nakli bomb tha. Daro mat, sirf confetti hai 🎊",
    doneLine: "Saare balloons khatam! Achievement: Balloon Assassin 🎯",
    nextButton: "Aage chalo ➡️",
  },
  wheel: {
    title: "Kismat ka Chakka 🎡",
    hint: "Wheel ghumao aur dekho aaj tumhari kismat mein kya hai!",
    prizes: ["Imaginary samosa 🥟", "Unlimited birthday excuses 🎟️", "Ek din ki chhutti 🏖️", "Billi ka paw-print 🐾", "Robot ki maafi 🤖", "Double cake 🎂🎂", "Kuch nahi 😂", "VIP treatment 👑", "Karela-free saal 🥒🚫", "Robot ka WiFi password 📶"],
    spinButton: "Ghumao! 🎡",
    maxSpins: 3,
    outOfSpins: "Spins khatam! Kismat ne bola: 'Bas kar, aur kitna loge?' 😂",
    nextButton: "Final reveal 🎉",
  },
  showQuiz: true,
  showBalloons: true,
  whack: {
    title: "Karela Maaro 🔨🥒",
    howTo: "Gaddhon se karela 🥒, mirchi 🌶️, alarm ⏰ aur homework 📚 nikal rahe hain — jaldi tap karke bhagao! Par cake 🎂 aur Billu Billi 🐱 ko mat maarna, warna life jayegi. 🥟 golden samosa = bonus!",
    startButton: "Hathoda uthao 🔨",
    seconds: 30,
    target: 18,
    lives: 3,
    upTime: 1100,
    hitItems: "🥒🌶️⏰📚",
    avoidItems: "🎂🐱",
    bonusItem: "🥟",
    hitLines: "Dhishoom! 💥|Karela gaya! 🥒|Bhaag mirchi bhaag 🌶️|Alarm band! ⏰|Homework cancel 📚|Thwack!",
    avoidLines: "Arre! Cake ko kyun maara?! 🎂😭|Billu Billi: 'Hiss! Ye assault hai!' 🐱⚖️|Galat target, boss 🫠",
    twistLine: "⚠️ TWIST: Billu Billi ne gaddhon mein zoomies laga di! Speed double! 🐱⚡",
    winTitle: "Achievement unlocked: Karela Terminator 🔨🏆",
    loseTitle: "Karele jeet gaye... is baar 🥒😏",
    nextButton: "Aage chalo ➡️",
    retryButton: "Ek baar aur 🔁",
    skipButton: "Game skip ⏭",
  },
  memory: {
    title: "Jodi Milao 🃏",
    howTo: "Patte palto aur same emoji ki jodi milao. Kam moves = zyada izzat. Dhyaan se — beech mein 🃏 Joker card hai. Usse chhua toh Billu Billi saare patte bikhra degi 😼",
    startButton: "Patte bichhao 🃏",
    pairs: "🎂🥟🎈🐱🤖🎁🍫",
    seconds: 75,
    jokers: true,
    jokerLine: "🃏 JOKER! Billu Billi ne saare patte paw se bikhra diye. Hehe 🐱",
    matchLines: "Jodi ban gayi! 🤝|Shaadi pakki... matlab jodi pakki 😂|Dimaag tez hai! 🧠|Sharp memory 🔥|Waah ustaad!",
    missLines: "Nahi yaar 🙈|Galat jodi, tension mat lo|Yaad karo, yaad karo... 🤔|Haha, ye dono dost nahi hain 😂",
    winTitle: "Achievement: Hathi jaisi yaaddasht 🐘🏆",
    loseTitle: "Time khatam! Yaaddasht ne bhi chhutti le li 🏖️",
    nextButton: "Aage chalo ➡️",
    retryButton: "Ek baar aur 🔁",
    skipButton: "Game skip ⏭",
  },
  stacker: {
    title: "Cake Tower 🏗️🎂",
    howTo: "Cake ki layer left-right jhool rahi hai. Sahi time pe tap karo (ya Space dabao) taaki neeche wali layer ke upar gire. Jo hissa bahar latka, wo kat jayega! Building ko top tak le jao.",
    startButton: "Construction shuru 👷",
    target: 10,
    lives: 3,
    speed: 1,
    perfectLines: "PERFECT! Engineer ho kya? 📐|Bilkul seedha! 🎯|Mistri bhi impressed 👷",
    trimLines: "Thoda kat gaya, chalega ✂️|Tedha hai par apna hai 😌|Architect ro raha hai 😭|Chalo, design hai ye",
    missLines: "Layer gir gayi! 🫠|Dhadaam! 💥|Ye toh floor pe aa gaya 😂",
    twistLine: "⚠️ TWIST: Billu Billi table pe kood gayi! Ab layers tez jhoolengi 🐱💨",
    winTitle: "Achievement: Cake Tower Engineer 🏗️🏆",
    loseTitle: "Building gir gayi... par cake toh cake hai 🎂",
    nextButton: "Aage chalo ➡️",
    retryButton: "Phir se banao 🔁",
    skipButton: "Game skip ⏭",
  },
  showWheel: true,
  showWhack: true,
  showMemory: true,
  showStacker: true,
  layout: {},
};

const arr = (v: unknown, d: string[]) => (Array.isArray(v) ? (v as string[]) : d);

export function mergeConfig(raw: unknown): GiftConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<GiftConfig>;
  const d = DEFAULT_CONFIG;
  const merged: GiftConfig = {
    ...d,
    ...r,
    theme: { ...d.theme, ...(r.theme ?? {}) },
    opening: { ...d.opening, ...(r.opening ?? {}) },
    game: { ...d.game, ...(r.game ?? {}) },
    chaos: { ...d.chaos, ...(r.chaos ?? {}) },
    surprisesIntro: { ...d.surprisesIntro, ...(r.surprisesIntro ?? {}) },
    finale: { ...d.finale, ...(r.finale ?? {}) },
    surprises: Array.isArray(r.surprises) ? r.surprises : d.surprises,
    quiz: { ...d.quiz, ...(r.quiz ?? {}) },
    balloons: { ...d.balloons, ...(r.balloons ?? {}) },
    wheel: { ...d.wheel, ...(r.wheel ?? {}) },
    whack: { ...d.whack, ...(r.whack ?? {}) },
    memory: { ...d.memory, ...(r.memory ?? {}) },
    stacker: { ...d.stacker, ...(r.stacker ?? {}) },
    layout: r.layout && typeof r.layout === "object" ? r.layout : {},
  };
  merged.opening.robotLines = arr(merged.opening.robotLines, d.opening.robotLines);
  merged.opening.fixReplies = arr(merged.opening.fixReplies, d.opening.fixReplies);
  merged.chaos.complaints = arr(merged.chaos.complaints, d.chaos.complaints);
  merged.chaos.tapReactions = arr(merged.chaos.tapReactions, d.chaos.tapReactions);
  merged.chaos.rareLines = arr(merged.chaos.rareLines, d.chaos.rareLines);
  merged.chaos.buttonDodges = arr(merged.chaos.buttonDodges, d.chaos.buttonDodges);
  merged.finale.achievements = arr(merged.finale.achievements, d.finale.achievements);
  merged.quiz.questions = arr(merged.quiz.questions, d.quiz.questions);
  merged.quiz.reactions = arr(merged.quiz.reactions, d.quiz.reactions);
  merged.balloons.messages = arr(merged.balloons.messages, d.balloons.messages);
  merged.wheel.prizes = arr(merged.wheel.prizes, d.wheel.prizes);
  merged.finale.jokes = arr(merged.finale.jokes, d.finale.jokes);
  if (!["easy", "normal", "hard", "custom"].includes(merged.game.difficulty)) merged.game.difficulty = "normal";
  return merged;
}

export function fill(text: string, c: GiftConfig) {
  return String(text ?? "").replaceAll("{name}", c.name).replaceAll("{nickname}", c.nickname);
}

export const pick = <T,>(list: T[], avoid?: T): T | undefined => {
  const pool = list.length > 1 && avoid !== undefined ? list.filter((x) => x !== avoid) : list;
  return pool[Math.floor(Math.random() * pool.length)];
};
