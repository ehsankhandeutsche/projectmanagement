import { useEffect, useState } from 'react'
import { Calendar, Check, Hand } from 'lucide-react'
import { api, type BoardCard, type ColumnKey } from '../api'
import { useFetch } from '../hooks'
import { ErrorState, Loading } from '../components/StateView'

type Board = Record<ColumnKey, BoardCard[]>

interface ColumnMeta {
  key: ColumnKey
  title: string
  dot: string
  badgeBg: string
  badgeColor: string
  tagBg: string
  tagColor: string
  hlBorder: string
  hlBg: string
  done?: boolean
}

const COLUMNS: ColumnMeta[] = [
  { key: 'todo', title: 'Backlog', dot: '#64748B', badgeBg: '#E2E8F0', badgeColor: '#64748B', tagBg: '#F1F5F9', tagColor: '#64748B', hlBorder: '#2563EB', hlBg: '#EFF6FF' },
  { key: 'in_progress', title: 'In Progress', dot: '#2563EB', badgeBg: '#DBEAFE', badgeColor: '#2563EB', tagBg: '#EFF6FF', tagColor: '#2563EB', hlBorder: '#2563EB', hlBg: '#EFF6FF' },
  { key: 'review', title: 'In Review', dot: '#D97706', badgeBg: '#FFFBEB', badgeColor: '#D97706', tagBg: '#FFFBEB', tagColor: '#D97706', hlBorder: '#D97706', hlBg: '#FFFBEB' },
  { key: 'done', title: 'Done', dot: '#16A34A', badgeBg: '#F0FDF4', badgeColor: '#16A34A', tagBg: '#F0FDF4', tagColor: '#16A34A', hlBorder: '#16A34A', hlBg: '#F0FDF4', done: true },
]

function emptyBoard(): Board {
  return { todo: [], in_progress: [], review: [], done: [] }
}

export default function Kanban({ userId }: { userId: number }) {
  const { data, loading, error, refetch } = useFetch(() => api.board(1), [])
  const [board, setBoard] = useState<Board>(emptyBoard)
  const [draggedId, setDraggedId] = useState<number | null>(null)
  const [dragOverCol, setDragOverCol] = useState<ColumnKey | null>(null)

  // Sync local board whenever the server data changes.
  useEffect(() => {
    if (!data) return
    const next = emptyBoard()
    for (const col of data.columns) next[col.key] = col.tasks
    setBoard(next)
  }, [data])

  if (loading) return <Loading label="Loading board…" />
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />

  const total = COLUMNS.reduce((sum, c) => sum + board[c.key].length, 0)
  const criticalCount = Object.values(board)
    .flat()
    .filter((t) => t.priority === 'Critical').length

  const findColumn = (id: number): ColumnKey | null =>
    (Object.keys(board) as ColumnKey[]).find((k) => board[k].some((t) => t.id === id)) ?? null

  const handleDrop = async (target: ColumnKey) => {
    setDragOverCol(null)
    if (draggedId == null) return
    const from = findColumn(draggedId)
    if (!from || from === target) {
      setDraggedId(null)
      return
    }
    const card = board[from].find((t) => t.id === draggedId)!
    // Optimistic move
    setBoard((prev) => ({
      ...prev,
      [from]: prev[from].filter((t) => t.id !== draggedId),
      [target]: [...prev[target], card],
    }))
    const id = draggedId
    setDraggedId(null)
    try {
      await api.moveTask(id, target, userId)
    } catch {
      refetch() // revert to server truth on failure
    }
  }

  return (
    <div className="animate-fadeUp flex flex-col" style={{ height: 'calc(100vh - 130px)' }}>
      {/* Toolbar */}
      <div className="mb-4 flex flex-shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-[8px] bg-navy px-[13px] py-[6px] text-[12px] font-bold text-white">
            All Tasks ({total})
          </div>
          <div className="cursor-pointer rounded-[8px] border border-[#E5E9F0] bg-white px-[13px] py-[6px] text-[12px] text-[#64748B]">
            My Tasks
          </div>
          <div className="cursor-pointer rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-[13px] py-[6px] text-[12px] font-bold text-[#DC2626]">
            Critical ({criticalCount})
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-[5px] text-[12px] text-[#94A3B8]">
            <Hand size={13} strokeWidth={2} className="text-gold" />
            Drag cards to update status
          </div>
          <button className="cursor-pointer rounded-[8px] bg-navy px-4 py-2 text-[12px] font-bold text-white">
            + Add Task
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="grid flex-1 grid-cols-1 gap-[14px] overflow-hidden md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const over = dragOverCol === col.key
          return (
            <div
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (dragOverCol !== col.key) setDragOverCol(col.key)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverCol(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                void handleDrop(col.key)
              }}
              className="flex flex-col gap-[10px] overflow-y-hidden rounded-[12px] p-3 transition-all"
              style={{
                background: over ? col.hlBg : '#F8FAFC',
                border: over ? `2px dashed ${col.hlBorder}` : '2px solid #E9EDF5',
              }}
            >
              {/* Column header */}
              <div
                className="flex flex-shrink-0 items-center justify-between px-1 pb-[10px]"
                style={{ borderBottom: `2px solid ${col.dot}` }}
              >
                <div className="flex items-center gap-2">
                  <div className="h-[9px] w-[9px] rounded-full" style={{ background: col.dot }} />
                  <span className="text-[12.5px] font-extrabold text-[#334155]">{col.title}</span>
                </div>
                <span
                  className="rounded-[10px] px-[9px] py-[2px] text-[10.5px] font-extrabold"
                  style={{ background: col.badgeBg, color: col.badgeColor }}
                >
                  {board[col.key].length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-[10px] overflow-y-auto pt-[2px]">
                {board[col.key].map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedId(task.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => {
                      setDraggedId(null)
                      setDragOverCol(null)
                    }}
                    className="task-card relative cursor-grab overflow-hidden rounded-[10px] border border-[#F1F5F9] bg-white p-3 shadow-[0_1px_4px_rgba(0,0,0,0.07)] active:cursor-grabbing"
                    style={{ opacity: draggedId === task.id ? 0.5 : col.done ? 0.82 : 1 }}
                  >
                    <div
                      className="absolute left-0 right-0 top-0 h-[3px] rounded-t-[10px]"
                      style={{ background: col.done ? '#16A34A' : task.pColor }}
                    />
                    <div className="mt-[5px]">
                      <div className="mb-2 flex items-center justify-between">
                        <span
                          className="rounded-[5px] px-2 py-[2px] text-[10px] font-extrabold tracking-[0.3px]"
                          style={{ background: task.pBg, color: task.pColor }}
                        >
                          {task.priority}
                        </span>
                        <span
                          className="rounded-[5px] px-[7px] py-[2px] text-[10px]"
                          style={{ background: col.tagBg, color: col.tagColor }}
                        >
                          {task.tag}
                        </span>
                      </div>
                      <div
                        className="mb-[10px] text-[12.5px] font-semibold leading-[1.4]"
                        style={{
                          color: col.done ? '#94A3B8' : '#1E293B',
                          textDecoration: col.done ? 'line-through' : 'none',
                        }}
                      >
                        {task.title}
                      </div>
                      <div className="flex items-center justify-between">
                        <div
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                          style={{ background: task.aColor }}
                        >
                          {task.assignee}
                        </div>
                        <div className="flex items-center gap-[3px] text-[10.5px] text-[#94A3B8]">
                          {col.done ? (
                            <>
                              <Check size={10} strokeWidth={2.5} className="text-[#22C55E]" />
                              Done {task.due}
                            </>
                          ) : (
                            <>
                              <Calendar size={10} strokeWidth={2} className="text-[#94A3B8]" />
                              {task.due}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
