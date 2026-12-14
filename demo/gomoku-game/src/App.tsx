import { useCallback, useEffect, useRef, useState } from 'react'
import Board from './components/Board'
import {
  checkWin,
  createBoard,
  findBestMove,
  idx,
  isBoardFull,
  type Board as BoardType,
  type Move,
  type Player,
} from './game/engine'

type Mode = 'pve' | 'pvp'

const AI_PLAYER: Player = 2
const HUMAN_PLAYER: Player = 1

export default function App() {
  const [board, setBoard] = useState<BoardType>(() => createBoard())
  const [moves, setMoves] = useState<Move[]>([])
  const [winner, setWinner] = useState<Player | null>(null)
  const [winSet, setWinSet] = useState<Set<number>>(() => new Set())
  const [draw, setDraw] = useState(false)
  const [mode, setMode] = useState<Mode>('pve')
  const [thinking, setThinking] = useState(false)
  const timerRef = useRef<number | null>(null)

  const currentPlayer: Player = moves.length % 2 === 0 ? 1 : 2
  const lastMove = moves.length > 0 ? moves[moves.length - 1] : null
  const gameOver = winner !== null || draw

  const place = useCallback(
    (x: number, y: number) => {
      const i = idx(x, y)
      setBoard((prev) => {
        if (prev[i] !== 0) return prev
        const next = prev.slice()
        next[i] = (moves.length % 2 === 0 ? 1 : 2) as Player
        const result = checkWin(next, { x, y })
        if (result) {
          setWinner(result.winner)
          setWinSet(new Set(result.line.map((m) => idx(m.x, m.y))))
        } else if (isBoardFull(next)) {
          setDraw(true)
        }
        return next
      })
      setMoves((prev) => [...prev, { x, y }])
    },
    [moves.length],
  )

  const onPlay = useCallback(
    (x: number, y: number) => {
      if (gameOver || thinking || board[idx(x, y)] !== 0) return
      if (mode === 'pve' && currentPlayer === AI_PLAYER) return
      place(x, y)
    },
    [board, currentPlayer, gameOver, mode, place, thinking],
  )

  // AI 落子
  useEffect(() => {
    if (mode !== 'pve' || gameOver || currentPlayer !== AI_PLAYER) return
    setThinking(true)
    timerRef.current = window.setTimeout(() => {
      const m = findBestMove(board, AI_PLAYER)
      if (m) {
        place(m.x, m.y)
      }
      setThinking(false)
    }, 400)
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [board, currentPlayer, gameOver, mode, place])

  const restart = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setBoard(createBoard())
    setMoves([])
    setWinner(null)
    setWinSet(new Set())
    setDraw(false)
    setThinking(false)
  }, [])

  const undo = useCallback(() => {
    if (moves.length === 0 || thinking) return
    const count = mode === 'pve' ? (moves.length >= 2 ? 2 : 1) : 1
    const kept = moves.slice(0, moves.length - count)
    const nextBoard = createBoard()
    kept.forEach((m, i) => {
      nextBoard[idx(m.x, m.y)] = ((i % 2 === 0 ? 1 : 2) as Player)
    })
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setBoard(nextBoard)
    setMoves(kept)
    setWinner(null)
    setWinSet(new Set())
    setDraw(false)
    setThinking(false)
  }, [mode, moves, thinking])

  const status = winner
    ? winner === HUMAN_PLAYER
      ? mode === 'pve'
        ? '🎉 你赢了！黑棋五连'
        : '🎉 黑棋获胜！'
      : mode === 'pve'
        ? '🤖 AI 获胜！白棋五连'
        : '🎉 白棋获胜！'
    : draw
      ? '🤝 平局，棋盘已下满'
      : thinking
        ? 'AI 思考中…'
        : `轮到 ${currentPlayer === 1 ? '⚫ 黑棋（你）' : mode === 'pve' ? '⚪ 白棋（AI）' : '⚪ 白棋'}`

  return (
    <div className="app">
      <header className="header">
        <h1>五子棋 Gomoku</h1>
        <p className="subtitle">15×15 · 人机对战 / 双人对战 · 先成五者胜</p>
      </header>

      <div className="toolbar">
        <div className="mode-switch" role="group" aria-label="对战模式">
          <button
            className={mode === 'pve' ? 'chip active' : 'chip'}
            onClick={() => {
              if (mode !== 'pve') {
                setMode('pve')
                restart()
              }
            }}
          >
            🤖 人机对战
          </button>
          <button
            className={mode === 'pvp' ? 'chip active' : 'chip'}
            onClick={() => {
              if (mode !== 'pvp') {
                setMode('pvp')
                restart()
              }
            }}
          >
            👥 双人对战
          </button>
        </div>
        <div className="actions">
          <button className="btn" onClick={undo} disabled={moves.length === 0 || thinking}>
            ↩ 悔棋
          </button>
          <button className="btn primary" onClick={restart}>
            ↻ 重新开始
          </button>
        </div>
      </div>

      <div className={`status ${gameOver ? 'over' : ''}`}>{status}</div>

      <Board
        board={board}
        winSet={winSet}
        lastMove={lastMove}
        disabled={gameOver || thinking || (mode === 'pve' && currentPlayer === AI_PLAYER)}
        onPlay={onPlay}
      />

      <footer className="footer">
        第 {moves.length} 手 ·{' '}
        {mode === 'pve' ? '执黑先行，AI 执白' : '黑先白后，轮流落子'}
      </footer>
    </div>
  )
}
