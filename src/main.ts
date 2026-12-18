import "./style.css";
import { SIZE, at, pos, other, findWin, isFull, think, type Board, type Difficulty, type Stone } from "./engine";

type Mode = "ai" | "pvp";
type Lang = "zh" | "en";

const words = {
  zh: {
    title: "五子棋",
    tagline: "五子连珠 · 落子无悔，也可以悔",
    aiMode: "人机对弈",
    pvpMode: "双人对弈",
    playLabel: "对局设置",
    difficulty: "难度",
    first: "先手",
    easy: "轻松",
    normal: "普通",
    hard: "大师",
    blackFirst: "我执黑先手",
    whiteFirst: "我执白后手",
    win: "胜",
    loss: "负",
    draw: "和",
    moves: "落子",
    yourTurn: "轮到你落子",
    aiTurn: "电脑正在落子",
    blackTurn: "轮到黑棋",
    whiteTurn: "轮到白棋",
    thinking: "电脑正在思考",
    hint: "点击棋盘交叉点落子，横、竖、斜先连成五子获胜",
    undo: "悔棋",
    restart: "重新开始",
    again: "再来一局",
    youWin: "你赢了！",
    youLose: "电脑赢了",
    drawTitle: "平局",
    blackWin: "黑棋获胜",
    whiteWin: "白棋获胜",
    winSub: "漂亮的一局，再来一盘？",
    loseSub: "再想想，下一步就能赢回来",
    drawSub: "旗鼓相当，棋盘已满",
    pvpSub: "五子连珠，对局结束",
    cell: "交叉点",
  },
  en: {
    title: "Gomoku",
    tagline: "Five in a row · think twice, undo once",
    aiMode: "Vs computer",
    pvpMode: "Two players",
    playLabel: "Game setup",
    difficulty: "Difficulty",
    first: "First move",
    easy: "Easy",
    normal: "Normal",
    hard: "Master",
    blackFirst: "I play Black",
    whiteFirst: "I play White",
    win: "Wins",
    loss: "Losses",
    draw: "Draws",
    moves: "Moves",
    yourTurn: "Your turn",
    aiTurn: "Computer's turn",
    blackTurn: "Black to move",
    whiteTurn: "White to move",
    thinking: "Computer is thinking",
    hint: "Tap an intersection. Five in a row horizontally, vertically or diagonally wins",
    undo: "Undo",
    restart: "New game",
    again: "Play again",
    youWin: "You win!",
    youLose: "Computer wins",
    drawTitle: "Draw",
    blackWin: "Black wins",
    whiteWin: "White wins",
    winSub: "Well played. One more game?",
    loseSub: "Think it over and try again",
    drawSub: "Evenly matched, the board is full",
    pvpSub: "Five in a row. Game over",
    cell: "Intersection",
  },
} satisfies Record<Lang, Record<string, string>>;

type Key = keyof typeof words.zh;
let lang: Lang = nt.context.language === "en" ? "en" : "zh";
const t = (key: Key): string => words[lang][key];

interface Stats {
  [key: string]: number;
  win: number;
  loss: number;
  draw: number;
}

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <div class="wrap">
    <header class="head">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M4 4h16v16H4z" /><path d="M4 9.33h16M4 14.66h16M9.33 4v16M14.66 4v16" />
            <circle cx="9.33" cy="9.33" r="1.7" fill="currentColor" stroke="none" />
            <circle cx="14.66" cy="14.66" r="1.7" />
          </svg>
        </div>
        <div>
          <h1 id="title"></h1>
          <p class="tagline" id="tagline"></p>
        </div>
      </div>
      <div class="scores">
        <div class="score"><b id="score-win">0</b><span id="label-win"></span></div>
        <div class="score"><b id="score-loss">0</b><span id="label-loss"></span></div>
        <div class="score"><b id="score-draw">0</b><span id="label-draw"></span></div>
      </div>
    </header>

    <section class="board-area">
      <div class="board" id="board">
        <div class="grid">
          <div class="lines" id="lines"></div>
          <div class="cells" id="cells"></div>
        </div>
        <div class="result" id="result" hidden>
          <div class="result-card">
            <div class="result-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 12.5 9 17.5 20 6.5" />
              </svg>
            </div>
            <h2 id="result-title"></h2>
            <p id="result-sub"></p>
            <nt-button id="again"></nt-button>
          </div>
        </div>
      </div>
    </section>

    <footer class="actions">
      <nt-button id="undo" variant="text"></nt-button>
      <nt-button id="restart" variant="text"></nt-button>
    </footer>

    <div class="side">
      <section class="card">
        <div class="status">
          <div class="turn">
            <span class="mini-stone black" id="turn-dot"></span>
            <span class="turn-text" id="status"></span>
            <span class="thinking-dots" id="thinking" hidden><i></i><i></i><i></i></span>
          </div>
          <span class="moves" id="moves"></span>
        </div>
        <p class="tagline" id="hint" style="margin-top: 10px"></p>
      </section>

      <section class="card">
        <p class="card-title" id="play-label"></p>
        <div class="seg" role="group">
          <button type="button" id="mode-ai"></button>
          <button type="button" id="mode-pvp"></button>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="level" id="label-difficulty"></label>
            <nt-select id="level">
              <option value="easy"></option>
              <option value="normal"></option>
              <option value="hard"></option>
            </nt-select>
          </div>
          <div class="field">
            <label for="first" id="label-first"></label>
            <nt-select id="first">
              <option value="black"></option>
              <option value="white"></option>
            </nt-select>
          </div>
        </div>
      </section>
    </div>
  </div>
`;

function q<T extends Element>(selector: string): T {
  return app.querySelector<T>(selector)!;
}

let board: Board = new Uint8Array(SIZE * SIZE);
let history: { i: number; color: Stone }[] = [];
let mode: Mode = "ai";
let level: Difficulty = "normal";
let human: Stone = 1;
let turn: Stone = 1;
let last = -1;
let winner: Stone = 0;
let winCells: number[] = [];
let over = false;
let thinking = false;
let generation = 0;
let stats: Stats = { win: 0, loss: 0, draw: 0 };

const stars = new Set([at(3, 3), at(11, 3), at(7, 7), at(3, 11), at(11, 11)]);
const cells: HTMLButtonElement[] = [];

function buildBoard(): void {
  const lines = q<HTMLElement>("#lines");
  for (let k = 0; k < SIZE; k++) {
    const h = document.createElement("div");
    h.className = "line h";
    h.style.top = `calc(${k + 0.5} * 100% / ${SIZE})`;
    const v = document.createElement("div");
    v.className = "line v";
    v.style.left = `calc(${k + 0.5} * 100% / ${SIZE})`;
    lines.append(h, v);
  }

  const holder = q<HTMLElement>("#cells");
  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.addEventListener("click", () => play(i));
    cells.push(cell);
    holder.append(cell);
  }
}

function renderTexts(): void {
  q("#title").textContent = t("title");
  q("#tagline").textContent = t("tagline");
  q("#play-label").textContent = t("playLabel");
  q("#label-difficulty").textContent = t("difficulty");
  q("#label-first").textContent = t("first");
  q("#label-win").textContent = t("win");
  q("#label-loss").textContent = t("loss");
  q("#label-draw").textContent = t("draw");
  q("#hint").textContent = t("hint");
  q("#undo").textContent = t("undo");
  q("#restart").textContent = t("restart");
  q("#again").textContent = t("again");

  const ai = q<HTMLButtonElement>("#mode-ai");
  const pvp = q<HTMLButtonElement>("#mode-pvp");
  ai.textContent = t("aiMode");
  pvp.textContent = t("pvpMode");
  ai.setAttribute("aria-pressed", String(mode === "ai"));
  pvp.setAttribute("aria-pressed", String(mode === "pvp"));

  const labels: [string, Key][] = [
    ["easy", "easy"],
    ["normal", "normal"],
    ["hard", "hard"],
  ];
  for (const [value, key] of labels) q(`#level option[value="${value}"]`).textContent = t(key);
  q('#first option[value="black"]').textContent = t("blackFirst");
  q('#first option[value="white"]').textContent = t("whiteFirst");

  const levelEl = q<HTMLElement>("#level");
  const firstEl = q<HTMLElement>("#first");
  levelEl.setAttribute("value", level);
  firstEl.setAttribute("value", human === 1 ? "black" : "white");
  (levelEl as HTMLSelectElement).value = level;
  (firstEl as HTMLSelectElement).value = human === 1 ? "black" : "white";
}

function paintCell(i: number): void {
  const cell = cells[i];
  const stone = board[i];
  const classes = ["cell"];
  if (stars.has(i)) classes.push("star");
  if (stone) classes.push("filled");
  if (i === last) classes.push("last");
  if (winCells.includes(i)) classes.push("win");
  cell.className = classes.join(" ");
  cell.replaceChildren();

  if (stone) {
    const dot = document.createElement("span");
    dot.className = `stone ${stone === 1 ? "black" : "white"}`;
    cell.append(dot);
  }

  const { x, y } = pos(i);
  cell.setAttribute("aria-label", `${t("cell")} ${x + 1}, ${y + 1}`);
  cell.disabled = over || thinking || stone !== 0 || (mode === "ai" && turn !== human);
}

function renderScores(): void {
  q("#score-win").textContent = String(stats.win);
  q("#score-loss").textContent = String(stats.loss);
  q("#score-draw").textContent = String(stats.draw);
}

function renderStatus(): void {
  q("#turn-dot").className = `mini-stone ${turn === 1 ? "black" : "white"}`;

  let status: string;
  if (over) {
    if (!winner) status = t("drawTitle");
    else if (mode === "ai") status = winner === human ? t("youWin") : t("youLose");
    else status = winner === 1 ? t("blackWin") : t("whiteWin");
  } else if (thinking) {
    status = t("thinking");
  } else if (mode === "ai") {
    status = turn === human ? t("yourTurn") : t("aiTurn");
  } else {
    status = turn === 1 ? t("blackTurn") : t("whiteTurn");
  }
  q("#status").textContent = status;
  const thinkingEl = q<HTMLElement>("#thinking");
  if (thinking) thinkingEl.removeAttribute("hidden");
  else thinkingEl.setAttribute("hidden", "");
  q("#moves").textContent = `${t("moves")} ${history.length}`;

  const undo = q<HTMLElement>("#undo");
  const canUndo = !over && !thinking && (mode === "pvp" ? history.length >= 1 : history.length >= (human === 1 ? 2 : 3));
  if (canUndo) undo.removeAttribute("disabled");
  else undo.setAttribute("disabled", "true");
}

function renderResult(): void {
  const box = q<HTMLElement>("#result");
  if (over) box.removeAttribute("hidden");
  else box.setAttribute("hidden", "");
  if (!over) return;

  if (!winner) {
    q("#result-title").textContent = t("drawTitle");
    q("#result-sub").textContent = t("drawSub");
  } else if (mode === "ai") {
    const mine = winner === human;
    q("#result-title").textContent = mine ? t("youWin") : t("youLose");
    q("#result-sub").textContent = mine ? t("winSub") : t("loseSub");
  } else {
    q("#result-title").textContent = winner === 1 ? t("blackWin") : t("whiteWin");
    q("#result-sub").textContent = t("pvpSub");
  }
}

function render(): void {
  for (let i = 0; i < cells.length; i++) paintCell(i);
  renderScores();
  renderStatus();
  renderResult();
}

function place(i: number, color: Stone): void {
  board[i] = color;
  history.push({ i, color });
  last = i;
}

function finish(result: { winner: Stone; cells: number[] } | null): void {
  over = true;
  thinking = false;
  winner = result?.winner ?? 0;
  winCells = result?.cells ?? [];

  if (mode === "ai") {
    if (!result) stats.draw++;
    else if (winner === human) stats.win++;
    else stats.loss++;
    void saveStats();
  }
  render();
}

function afterPlace(): void {
  const result = findWin(board);
  if (result) {
    finish(result);
    return;
  }
  if (isFull(board)) {
    finish(null);
    return;
  }
  turn = other(turn);
  render();
  if (mode === "ai" && turn !== human) void aiMove();
}

function play(i: number): void {
  if (over || thinking || board[i] !== 0) return;
  if (mode === "ai" && turn !== human) return;
  place(i, turn);
  afterPlace();
}

async function aiMove(): Promise<void> {
  const mine = generation;
  const color = other(human);
  thinking = true;
  render();
  await new Promise<void>((resolve) => setTimeout(resolve, 35));
  if (mine !== generation || over) {
    thinking = false;
    return;
  }

  const move = think(board, color, level);
  if (mine !== generation || over) {
    thinking = false;
    return;
  }

  thinking = false;
  if (move >= 0 && board[move] === 0) {
    place(move, color);
    afterPlace();
  } else {
    render();
  }
}

function restart(): void {
  generation++;
  board = new Uint8Array(SIZE * SIZE);
  history = [];
  turn = 1;
  last = -1;
  winner = 0;
  winCells = [];
  over = false;
  thinking = false;
  render();
  if (mode === "ai" && human === 2) void aiMove();
}

function undo(): void {
  if (over || thinking) return;
  const steps = mode === "pvp" ? 1 : 2;
  if (history.length < (mode === "pvp" ? 1 : human === 1 ? 2 : 3)) return;

  generation++;
  for (let k = 0; k < steps; k++) {
    const move = history.pop();
    if (move) board[move.i] = 0;
  }
  const previous = history[history.length - 1];
  turn = previous ? other(previous.color) : 1;
  last = previous?.i ?? -1;
  winner = 0;
  winCells = [];
  render();
}

function valueFrom(event: Event): string {
  const detail = (event as CustomEvent<unknown>).detail;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && "value" in detail) {
    return String((detail as { value: unknown }).value);
  }
  const target = event.target as HTMLElement & { value?: unknown };
  return target.value == null ? "" : String(target.value);
}

async function loadPrefs(): Promise<void> {
  try {
    const raw = await nt.device.storage.get("prefs");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const data = raw as Record<string, unknown>;
      if (data.mode === "ai" || data.mode === "pvp") mode = data.mode;
      if (data.level === "easy" || data.level === "normal" || data.level === "hard") level = data.level;
      if (data.human === 1 || data.human === 2) human = data.human;
    }
  } catch {
    // Device storage is optional; defaults are fine.
  }
}

function savePrefs(): Promise<void> {
  return nt.device.storage.set("prefs", { mode, level, human }).catch(() => undefined);
}

async function loadStats(): Promise<void> {
  try {
    const raw = await nt.storage.get("stats");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const data = raw as Record<string, unknown>;
      stats = {
        win: typeof data.win === "number" ? data.win : 0,
        loss: typeof data.loss === "number" ? data.loss : 0,
        draw: typeof data.draw === "number" ? data.draw : 0,
      };
    }
  } catch {
    // Keep the counters from this session.
  }
}

function saveStats(): Promise<void> {
  return nt.storage.set("stats", stats).catch(() => undefined);
}

q("#mode-ai").addEventListener("click", () => {
  if (mode === "ai") return;
  mode = "ai";
  void savePrefs();
  renderTexts();
  restart();
});

q("#mode-pvp").addEventListener("click", () => {
  if (mode === "pvp") return;
  mode = "pvp";
  void savePrefs();
  renderTexts();
  restart();
});

q("#level").addEventListener("change", (event) => {
  const value = valueFrom(event);
  if (value === "easy" || value === "normal" || value === "hard") level = value;
  q("#level").setAttribute("value", level);
  void savePrefs();
});

q("#first").addEventListener("change", (event) => {
  const next = valueFrom(event) === "white" ? 2 : 1;
  if (next === human) return;
  human = next;
  void savePrefs();
  renderTexts();
  restart();
});

q("#undo").addEventListener("click", undo);
q("#restart").addEventListener("click", restart);
q("#again").addEventListener("click", restart);

nt.on("context", () => {
  lang = nt.context.language === "en" ? "en" : "zh";
  renderTexts();
  render();
});

async function init(): Promise<void> {
  await Promise.all([loadPrefs(), loadStats()]);
  buildBoard();
  renderTexts();
  restart();
}

void init();
