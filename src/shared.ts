export const palette = [
  "#201c36",
  "#6c6980",
  "#bdc1ce",
  "#ffffff",
  "#894324",
  "#f1a475",
  "#ff394b",
  "#ff88bd",
  "#a82372",
  "#823ce7",
  "#493db6",
  "#2468ff",
  "#14c6ff",
  "#0aa893",
  "#127448",
  "#62d44f",
  "#c2ec38",
  "#ffe035",
  "#ff941b",
  "#eb5827",
];
export const sizes = [1, 4, 8, 14, 24, 40];
export const topics = [
  "Food",
  "Fruits",
  "Vehicles",
  "Famous people",
  "Objects",
  "Tech",
  "Companies",
  "Animals",
  "Sports",
] as const;
export type Topic = (typeof topics)[number];
export type Op = {
  target?: number;
  // Twice the reflection axis, in canvas coordinates (supports half pixels).
  mirrorX?: number;
  mirrorY?: number;
  tool:
    | "remove"
    | "pen"
    | "paintball"
    | "pencil"
    | "brush"
    | "eraser"
    | "fill"
    | "clear"
    | "undo"
    | "mirror";
  height?: number;
  color: number | string;
  size: number;
  points: number[];
  start: boolean;
  t: number;
};
export const expressions = ["Angry", "Crying", "Vomiting", "Confused"] as const;
export type Expression = (typeof expressions)[number];
export type Player = {
  bot?: string;
  reaction?: { name: Expression; until: number; silent?: boolean };
  id: string;
  name: string;
  look: number[];
  score: number;
  hits: number;
  away: number;
};
export type Art = {
  word: string;
  artist: string;
  ops: Op[];
  up: number;
  down: number;
};
export type Settings = {
  choiceTime: number;
  wordCount: number;
  topics: Topic[];
  rounds: number;
  time: number;
  max: number;
  custom: string;
  only: boolean;
  lock: boolean;
};
export type Phase = "lobby" | "starting" | "pick" | "draw" | "summary" | "end";
export type Chat = {
  result?: "wrong" | "close" | "correct";
  recipient?: string;
  name: string;
  text: string;
  private?: boolean;
};
export type View = {
  counts?: Record<string, number>;
  trial?: { id: string; end: number; start: number; yes: string[] };
  code: string;
  players: Player[];
  me: string;
  lastStanding: string;
  creator: string;
  host: string;
  phase: Phase;
  deadline: number;
  now: number;
  round: number;
  turn: number;
  drawer: string;
  settings: Settings;
  word: string;
  choices: string[];
  mask: string;
  hits: Record<string, number>;
  chat: Chat[];
  up: number;
  down: number;
  vote: number;
};
export const initial: Settings = {
  choiceTime: 15,
  wordCount: 3,
  topics: [],
  rounds: 3,
  time: 80,
  max: 8,
  custom: "",
  only: false,
  lock: false,
};
export const rank = (a: Player, b: Player) =>
  b.score - a.score || b.hits - a.hits;
