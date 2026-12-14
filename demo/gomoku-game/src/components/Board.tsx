import { memo } from 'react'
import { SIZE, idx, type Board, type Move } from '../game/engine'

interface BoardProps {
  board: Board
  winSet: Set<number>
  lastMove: Move | null
  disabled: boolean
  onPlay: (x: number, y: number) => void
}

const STAR_POINTS: ReadonlyArray<readonly [number, number]> = [
  [3, 3],
  [11, 3],
  [3, 11],
  [11, 11],
  [7, 7],
]

const pct = (i: number) => `${(i / (SIZE - 1)) * 100}%`

function BoardView({ board, winSet, lastMove, disabled, onPlay }: BoardProps) {
  const cells = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = idx(x, y)
      const stone = board[i]
      const isLast = lastMove !== null && lastMove.x === x && lastMove.y === y
      cells.push(
        <button
          key={i}
          className="cell"
          style={{ left: pct(x), top: pct(y) }}
          disabled={disabled}
          aria-label={`落子 ${x + 1},${y + 1}`}
          onClick={() => onPlay(x, y)}
        >
          {stone !== 0 && (
            <span
              className={`stone ${stone === 1 ? 'black' : 'white'}${
                winSet.has(i) ? ' win' : ''
              }`}
            >
              {isLast && <span className="last-mark" />}
            </span>
          )}
        </button>,
      )
    }
  }

  return (
    <div className="board">
      <div className="grid">
        {Array.from({ length: SIZE }, (_, i) => (
          <span key={`v${i}`} className="line v" style={{ left: pct(i) }} />
        ))}
        {Array.from({ length: SIZE }, (_, i) => (
          <span key={`h${i}`} className="line h" style={{ top: pct(i) }} />
        ))}
        {STAR_POINTS.map(([x, y]) => (
          <span
            key={`s${x}-${y}`}
            className="star"
            style={{ left: pct(x), top: pct(y) }}
          />
        ))}
        {cells}
      </div>
    </div>
  )
}

export default memo(BoardView)
