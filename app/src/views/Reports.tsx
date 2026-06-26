import {
  Zap,
  CheckCircle2,
  DollarSign,
  Clock,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'

interface ReportsData {
  summary: {
    label: string
    value: string
    delta: string
    deltaPositive: boolean
    icon: 'velocity' | 'completion' | 'budget' | 'cycle'
  }[]
  burndown: { day: string; ideal: number; actual: number | null }[]
  velocity: { sprint: string; committed: number; completed: number }[]
  budget: { project: string; allocated: number; spent: number; color: string }[]
  taskDistribution: { label: string; value: number; color: string }[]
}

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const ICONS = {
  velocity: { node: <Zap size={15} strokeWidth={2} className="text-[#2563EB]" />, bg: '#EFF6FF' },
  completion: {
    node: <CheckCircle2 size={15} strokeWidth={2} className="text-[#16A34A]" />,
    bg: '#F0FDF4',
  },
  budget: { node: <DollarSign size={15} strokeWidth={2} className="text-[#D97706]" />, bg: '#FFFBEB' },
  cycle: { node: <Clock size={15} strokeWidth={2} className="text-[#7C3AED]" />, bg: '#F5F3FF' },
} as const

function Card({
  title,
  subtitle,
  className,
  children,
}: {
  title: string
  subtitle?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={`rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)] ${className ?? ''}`}
    >
      <div className="mb-[14px]">
        <div className="text-[14px] font-extrabold text-navy">{title}</div>
        {subtitle && <div className="mt-[2px] text-[11px] text-[#94A3B8]">{subtitle}</div>}
      </div>
      {children}
    </div>
  )
}

function Burndown({ data }: { data: ReportsData['burndown'] }) {
  const W = 520
  const H = 200
  const padL = 8
  const padR = 8
  const padT = 12
  const padB = 24
  const innerW = W - padL - padR
  const innerH = H - padT - padB

  const max = Math.max(1, ...data.map((d) => Math.max(d.ideal, d.actual ?? 0)))
  const n = data.length
  const x = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * innerW)
  const y = (v: number) => padT + innerH - (v / max) * innerH

  const idealPts = data.map((d, i) => `${x(i)},${y(d.ideal)}`).join(' ')

  const actualData = data.filter((d) => d.actual !== null)
  const lastActualIdx = data.reduce((acc, d, i) => (d.actual !== null ? i : acc), -1)
  const actualPts = data
    .map((d, i) => (d.actual !== null ? `${x(i)},${y(d.actual)}` : null))
    .filter((p): p is string => p !== null)
    .join(' ')

  const areaPath =
    actualData.length > 0
      ? `M ${x(0)},${y(actualData[0].actual as number)} ${actualPts} L ${x(lastActualIdx)},${padT + innerH} L ${x(0)},${padT + innerH} Z`
      : ''

  const gridLines = [0, 0.25, 0.5, 0.75, 1]

  return (
    <>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: 'auto' }}
      >
        {/* gridlines */}
        {gridLines.map((g) => {
          const gy = padT + innerH - g * innerH
          return <line key={g} x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#F1F5F9" strokeWidth={1} />
        })}

        {/* actual area fill */}
        {areaPath && <path d={areaPath} fill="rgba(27,45,79,0.08)" />}

        {/* ideal (dashed gray) */}
        <polyline
          points={idealPts}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={2}
          strokeDasharray="5 4"
          strokeLinejoin="round"
        />

        {/* actual (solid navy) */}
        {actualPts && (
          <polyline
            points={actualPts}
            fill="none"
            stroke="#1B2D4F"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* x-axis day labels */}
        {data.map((d, i) => (
          <text
            key={d.day}
            x={x(i)}
            y={H - 6}
            fontSize={9}
            fill="#94A3B8"
            textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
          >
            {d.day}
          </text>
        ))}
      </svg>

      {/* legend */}
      <div className="mt-[10px] flex items-center gap-4">
        <span className="flex items-center gap-[6px] text-[11px] text-[#64748B]">
          <span className="inline-block h-[2px] w-[16px] rounded-full bg-[#CBD5E1]" />
          Ideal
        </span>
        <span className="flex items-center gap-[6px] text-[11px] text-[#64748B]">
          <span className="inline-block h-[2px] w-[16px] rounded-full bg-navy" />
          Actual
        </span>
      </div>
    </>
  )
}

function Velocity({ data }: { data: ReportsData['velocity'] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.committed, d.completed)))

  return (
    <>
      <div className="flex h-[180px] items-end justify-around gap-3">
        {data.map((d) => (
          <div key={d.sprint} className="flex h-full flex-1 flex-col items-center justify-end">
            <div className="relative flex w-full max-w-[54px] flex-1 items-end justify-center">
              {/* committed (light, behind) */}
              <div
                className="absolute bottom-0 w-full rounded-t-[5px] bg-[#DBEAFE]"
                style={{ height: `${(d.committed / max) * 100}%` }}
              />
              {/* completed (front) */}
              <div
                className="relative w-[62%] rounded-t-[5px] bg-[#2563EB]"
                style={{ height: `${(d.completed / max) * 100}%` }}
              >
                <span className="absolute -top-[16px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold text-[#334155]">
                  {d.completed}
                </span>
              </div>
            </div>
            <div className="mt-[6px] text-[11px] font-medium text-[#64748B]">{d.sprint}</div>
          </div>
        ))}
      </div>
      <div className="mt-[10px] flex items-center gap-4">
        <span className="flex items-center gap-[6px] text-[11px] text-[#64748B]">
          <span className="inline-block h-[10px] w-[10px] rounded-[3px] bg-[#DBEAFE]" />
          Committed
        </span>
        <span className="flex items-center gap-[6px] text-[11px] text-[#64748B]">
          <span className="inline-block h-[10px] w-[10px] rounded-[3px] bg-[#2563EB]" />
          Completed
        </span>
      </div>
    </>
  )
}

function Budget({ data }: { data: ReportsData['budget'] }) {
  return (
    <div className="flex flex-col gap-[16px]">
      {data.map((b) => {
        const ratio = b.allocated > 0 ? b.spent / b.allocated : 0
        const over = ratio > 0.85
        const fillColor = over ? '#EF4444' : b.color
        return (
          <div key={b.project}>
            <div className="mb-[6px] flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#334155]">{b.project}</span>
              <span className="text-[11px] text-[#64748B]">
                <strong style={{ color: over ? '#EF4444' : '#334155' }}>{usd.format(b.spent)}</strong>
                {' / '}
                {usd.format(b.allocated)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-[4px] bg-[#EEF2F7]">
              <div
                className="h-full rounded-[4px]"
                style={{ width: `${Math.min(100, ratio * 100)}%`, background: fillColor }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TaskDistribution({ data }: { data: ReportsData['taskDistribution'] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1

  return (
    <>
      {/* stacked bar */}
      <div className="flex h-[12px] w-full overflow-hidden rounded-[6px] bg-[#EEF2F7]">
        {data.map((d) => (
          <div
            key={d.label}
            style={{ width: `${(d.value / total) * 100}%`, background: d.color }}
            title={d.label}
          />
        ))}
      </div>

      {/* labeled rows */}
      <div className="mt-[16px] flex flex-col gap-[12px]">
        {data.map((d) => {
          const pct = Math.round((d.value / total) * 100)
          return (
            <div key={d.label} className="flex items-center gap-[10px]">
              <span
                className="h-[10px] w-[10px] flex-shrink-0 rounded-[3px]"
                style={{ background: d.color }}
              />
              <span className="w-[96px] flex-shrink-0 text-[12px] text-[#334155]">{d.label}</span>
              <div className="h-[6px] flex-1 overflow-hidden rounded-[3px] bg-[#EEF2F7]">
                <div
                  className="h-full rounded-[3px]"
                  style={{ width: `${pct}%`, background: d.color }}
                />
              </div>
              <span className="w-[28px] flex-shrink-0 text-right text-[12px] font-bold text-[#334155]">
                {d.value}
              </span>
              <span className="w-[36px] flex-shrink-0 text-right text-[11px] text-[#94A3B8]">{pct}%</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

export default function Reports({ data }: { data: ReportsData }) {
  const { summary, burndown, velocity, budget, taskDistribution } = data

  return (
    <div className="animate-fadeUp">
      {/* Summary cards */}
      <div className="mb-[18px] grid grid-cols-1 gap-[15px] sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((s) => {
          const ic = ICONS[s.icon]
          return (
            <div
              key={s.label}
              className="hover-card flex flex-col gap-[10px] rounded-[13px] border border-[#EEF2F7] bg-white p-[18px_20px] shadow-[0_1px_5px_rgba(0,0,0,0.06)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-[0.5px] text-[#64748B]">{s.label}</span>
                <div
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px]"
                  style={{ background: ic.bg }}
                >
                  {ic.node}
                </div>
              </div>
              <div className="text-[32px] font-black leading-none text-navy">{s.value}</div>
              <div
                className="flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: s.deltaPositive ? '#22C55E' : '#EF4444' }}
              >
                {s.deltaPositive ? (
                  <ChevronUp size={11} strokeWidth={2.5} />
                ) : (
                  <ChevronDown size={11} strokeWidth={2.5} />
                )}
                {s.delta}
              </div>
            </div>
          )
        })}
      </div>

      {/* Chart grid */}
      <div className="grid grid-cols-1 gap-[15px] lg:grid-cols-2">
        <Card title="Sprint Burndown" subtitle="Remaining work vs. ideal trajectory" className="lg:col-span-2">
          <Burndown data={burndown} />
        </Card>

        <Card title="Team Velocity" subtitle="Committed vs. completed per sprint">
          <Velocity data={velocity} />
        </Card>

        <Card title="Budget vs Spend" subtitle="Spend against allocation by project">
          <Budget data={budget} />
        </Card>

        <Card title="Task Distribution" subtitle="Tasks by status" className="lg:col-span-2">
          <TaskDistribution data={taskDistribution} />
        </Card>
      </div>
    </div>
  )
}
