export const SIZE = 15

export type Player = 1 | 2
export type Cell = 0 | 1 | 2
export type Board = Cell[]

export interface Move {
  x: number
  y: number
}

export interface WinResult {
  winner: Player
  line: Move[]
}

export const idx = (x: number, y: number) => y * SIZE + x

const inBounds = (x: number, y: number) =>
  x >= 0 && x < SIZE && y >= 0 && y < SIZE

export function createBoard(): Board {
  return new Array(SIZE * SIZE).fill(0) as Board
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]

export function checkWin(board: Board, last: Move): WinResult | null {
  const p = board[idx(last.x, last.y)]
  if (p === 0) return null
  for (const [dx, dy] of DIRS) {
    const line: Move[] = [last]
    for (const sign of [1, -1] as const) {
      let x = last.x + dx * sign
      let y = last.y + dy * sign
      while (inBounds(x, y) && board[idx(x, y)] === p) {
        line.push({ x, y })
        x += dx * sign
        y += dy * sign
      }
    }
    if (line.length >= 5) {
      return { winner: p, line }
    }
  }
  return null
}

export function isBoardFull(board: Board): boolean {
  return board.every((c) => c !== 0)
}

interface LineStats {
  count: number
  openEnds: number
}

/** 假设在 (x, y) 为 player 落子后，该方向形成的连子数与开放端数 */
function lineStats(
  board: Board,
  x: number,
  y: number,
  player: Player,
  dx: number,
  dy: number,
): LineStats {
  let count = 1
  let openEnds = 0
  for (const sign of [1, -1] as const) {
    let cx = x + dx * sign
    let cy = y + dy * sign
    while (inBounds(cx, cy) && board[idx(cx, cy)] === player) {
      count++
      cx += dx * sign
      cy += dy * sign
    }
    if (inBounds(cx, cy) && board[idx(cx, cy)] === 0) openEnds++
  }
  return { count, openEnds }
}

function patternScore(count: number, openEnds: number): number {
  if (count >= 5) return 1_000_000
  if (openEnds === 0) return 0
  switch (count) {
    case 4:
      return openEnds === 2 ? 100_000 : 12_000
    case 3:
      return openEnds === 2 ? 8_000 : 600
    case 2:
      return openEnds === 2 ? 350 : 50
    default:
      return openEnds === 2 ? 20 : 5
  }
}

/** 在 (x, y) 为 player 落子的总进攻价值（四个方向之和） */
function pointScore(board: Board, x: number, y: number, player: Player): number {
  let total = 0
  for (const [dx, dy] of DIRS) {
    const { count, openEnds } = lineStats(board, x, y, player, dx, dy)
    total += patternScore(count, openEnds)
  }
  return total
}

/** 收集已有棋子附近 2 格范围内的空点作为候选 */
function candidates(board: Board): Move[] {
  const result: Move[] = []
  let hasStone = false
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (board[idx(x, y)] !== 0) {
        hasStone = true
        continue
      }
      let near = false
      for (let dy = -2; dy <= 2 && !near; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (inBounds(nx, ny) && board[idx(nx, ny)] !== 0) {
            near = true
            break
          }
        }
      }
      if (near) result.push({ x, y })
    }
  }
  if (!hasStone) return [{ x: 7, y: 7 }]
  return result
}

const centerBias = (m: Move) =>
  (7 - Math.max(Math.abs(m.x - 7), Math.abs(m.y - 7))) * 2

/**
 * 启发式 AI：对每个候选点同时评估“自己落子的进攻价值”与
 * “对方落子的威胁价值”，取综合分最高的点。
 * 自身成五(100 万) > 拦截对方成五(90 万) > 双活四/活四 > …
 */
export function findBestMove(board: Board, ai: Player): Move | null {
  const human: Player = ai === 1 ? 2 : 1
  let best: Move | null = null
  let bestScore = -Infinity
  for (const m of candidates(board)) {
    const offense = pointScore(board, m.x, m.y, ai)
    const defense = pointScore(board, m.x, m.y, human)
    const score = offense + defense * 0.9 + centerBias(m)
    if (score > bestScore) {
      bestScore = score
      best = m
    }
  }
  return best
}
