/** Gomoku rules and a small alpha-beta opponent. 0 = empty, 1 = black, 2 = white. */

export const SIZE = 15;
export type Stone = 0 | 1 | 2;
export type Board = Uint8Array;
export type Difficulty = "easy" | "normal" | "hard";

export const other = (color: Stone): Stone => (color === 1 ? 2 : 1);
export const at = (x: number, y: number): number => y * SIZE + x;
export const pos = (i: number): { x: number; y: number } => ({ x: i % SIZE, y: Math.floor(i / SIZE) });

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

/** All lines of five or more cells, used by the board evaluation. */
const LINES: number[][] = (() => {
  const lines: number[][] = [];
  for (const [dx, dy] of DIRS) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const px = x - dx;
        const py = y - dy;
        if (px >= 0 && px < SIZE && py >= 0 && py < SIZE) continue;
        const line: number[] = [];
        let cx = x;
        let cy = y;
        while (cx >= 0 && cx < SIZE && cy >= 0 && cy < SIZE) {
          line.push(at(cx, cy));
          cx += dx;
          cy += dy;
        }
        if (line.length >= 5) lines.push(line);
      }
    }
  }
  return lines;
})();

function count(text: string, re: RegExp): number {
  return (text.match(re) ?? []).length;
}

/** Value of one line for one colour. `x` is that colour, `o` the opponent. */
function shape(text: string): number {
  if (count(text, /x{5}/g)) return 10_000_000;
  const openFour = count(text, /\.x{4}\./g);
  const four = Math.max(0, count(text, /x{4}/g) - openFour);
  const jumpFour =
    count(text, /x{2}\.x{2}/g) +
    count(text, /x{3}\.x/g) +
    count(text, /x\.x{3}/g) +
    count(text, /\.x{2}\.x\./g) +
    count(text, /\.x\.x{2}\./g);
  const openThree =
    count(text, /\.x{3}\./g) +
    count(text, /\.x{2}\.x\./g) +
    count(text, /\.x\.x{2}\./g);
  const three = Math.max(0, count(text, /x{3}/g) - count(text, /\.x{3}\./g));
  const openTwo = count(text, /\.x{2}\./g);
  const two = Math.max(0, count(text, /x{2}/g) - openTwo);
  return (
    openFour * 1_000_000 +
    four * 100_000 +
    jumpFour * 90_000 +
    openThree * 12_000 +
    three * 1_500 +
    openTwo * 150 +
    two * 25 +
    count(text, /\.x\./g) * 4
  );
}

/** Whole board, positive favours black. */
export function evaluate(board: Board): number {
  let total = 0;
  for (const line of LINES) {
    let black = "";
    let white = "";
    for (const i of line) {
      const v = board[i];
      black += v === 1 ? "x" : v === 2 ? "o" : ".";
      white += v === 2 ? "x" : v === 1 ? "o" : ".";
    }
    total += shape(black) - shape(white);
  }
  return total;
}

const forColor = (board: Board, color: Stone): number => (color === 1 ? evaluate(board) : -evaluate(board));

/** Finds five in a row and returns every stone of that run. */
export function findWin(board: Board): { winner: Stone; cells: number[] } | null {
  for (const color of [1, 2] as const) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (board[at(x, y)] !== color) continue;
        for (const [dx, dy] of DIRS) {
          const px = x - dx;
          const py = y - dy;
          if (px >= 0 && px < SIZE && py >= 0 && py < SIZE && board[at(px, py)] === color) continue;
          const cells: number[] = [];
          let cx = x;
          let cy = y;
          while (cx >= 0 && cx < SIZE && cy >= 0 && cy < SIZE && board[at(cx, cy)] === color) {
            cells.push(at(cx, cy));
            cx += dx;
            cy += dy;
          }
          if (cells.length >= 5) return { winner: color, cells };
        }
      }
    }
  }
  return null;
}

export function isFull(board: Board): boolean {
  return board.every((v) => v !== 0);
}

function hasNeighbour(board: Board, i: number): boolean {
  const { x, y } = pos(i);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) continue;
      if (board[at(nx, ny)] !== 0) return true;
    }
  }
  return false;
}

function candidates(board: Board): number[] {
  const list: number[] = [];
  for (let i = 0; i < board.length; i++) if (board[i] === 0 && hasNeighbour(board, i)) list.push(i);
  if (!list.length) list.push(at(7, 7));
  return list;
}

/** Quick local score of placing `color` at `i`. */
function local(board: Board, i: number, color: Stone): number {
  const { x, y } = pos(i);
  const foe = other(color);
  let score = 0;
  for (const [dx, dy] of DIRS) {
    let text = "";
    for (let k = -4; k <= 4; k++) {
      const nx = x + dx * k;
      const ny = y + dy * k;
      if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) {
        text += "o";
        continue;
      }
      const v = board[at(nx, ny)];
      text += k === 0 ? "x" : v === color ? "x" : v === foe ? "o" : ".";
    }
    score += shape(text);
  }
  return score;
}

/** Move ordering: reward what I gain and what the opponent would gain here. */
function ranked(board: Board, turn: Stone): number[] {
  const foe = other(turn);
  const center = at(7, 7);
  return candidates(board)
    .map((i) => {
      board[i] = turn;
      const mine = local(board, i, turn);
      board[i] = foe;
      const theirs = local(board, i, foe);
      board[i] = 0;
      const { x, y } = pos(i);
      const bias = Math.max(0, 8 - Math.abs(x - 7) - Math.abs(y - 7)) * 8 + (i === center ? 20 : 0);
      return { i, score: mine * 1.08 + theirs * 0.96 + bias };
    })
    .sort((a, b) => b.score - a.score)
    .map((m) => m.i);
}

function search(board: Board, depth: number, alpha: number, beta: number, turn: Stone, ai: Stone, deadline: number): number {
  const current = forColor(board, ai);
  if (Math.abs(current) >= 5_000_000) return current > 0 ? 1_000_000 - depth : -1_000_000 + depth;
  if (depth === 0 || Date.now() > deadline) return current;

  const moves = ranked(board, turn).slice(0, depth >= 3 ? 6 : 8);
  let best = turn === ai ? -Infinity : Infinity;
  for (const i of moves) {
    board[i] = turn;
    const value = search(board, depth - 1, alpha, beta, other(turn), ai, deadline);
    board[i] = 0;
    if (turn === ai) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
    if (Date.now() > deadline) break;
  }
  return best;
}

/** Picks the computer's move. All work is done on a copy of the board. */
export function think(source: Board, ai: Stone, level: Difficulty): number {
  const board = new Uint8Array(source);
  const moves = ranked(board, ai);
  if (!moves.length) return at(7, 7);

  if (level === "easy") {
    const pool = moves.slice(0, 5);
    const weights = [0.3, 0.27, 0.22, 0.14, 0.07];
    let roll = Math.random();
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[0];
  }

  const depth = level === "hard" ? 3 : 2;
  const width = level === "hard" ? 6 : 8;
  const deadline = Date.now() + (level === "hard" ? 1400 : 450);
  let best = moves[0];
  let bestValue = -Infinity;
  let alpha = -Infinity;

  for (const i of moves.slice(0, width)) {
    board[i] = ai;
    const value = search(board, depth - 1, alpha, Infinity, other(ai), ai, deadline);
    board[i] = 0;
    if (value > bestValue) {
      bestValue = value;
      best = i;
    }
    alpha = Math.max(alpha, bestValue);
    if (Date.now() > deadline) break;
  }
  return best;
}
