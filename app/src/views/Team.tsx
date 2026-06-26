import { Users, Wifi, Plane, Network } from 'lucide-react'

interface TeamMember {
  id: number
  initials: string
  name: string
  color: string
  role: string
  jobTitle: string
  department: string
  email: string
  status: 'online' | 'away' | 'offline'
  activeTasks: number
  capacityPct: number
  team: string
}

interface TeamData {
  summary: { totalMembers: number; online: number; onLeave: number; teams: number }
  members: TeamMember[]
}

const STATUS: Record<
  TeamMember['status'],
  { label: string; dot: string; text: string; bg: string }
> = {
  online: { label: 'Online', dot: '#22C55E', text: '#16A34A', bg: '#F0FDF4' },
  away: { label: 'Away', dot: '#F59E0B', text: '#D97706', bg: '#FFFBEB' },
  offline: { label: 'Offline', dot: '#94A3B8', text: '#64748B', bg: '#F1F5F9' },
}

function StatCard({
  label,
  value,
  iconBg,
  icon,
}: {
  label: string
  value: string
  iconBg: string
  icon: React.ReactNode
}) {
  return (
    <div className="hover-card flex flex-col gap-[10px] rounded-[13px] border border-[#EEF2F7] bg-white p-[18px_20px] shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold tracking-[0.5px] text-[#64748B]">{label}</span>
        <div
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px]"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
      </div>
      <div className="text-[32px] font-black leading-none text-navy">{value}</div>
    </div>
  )
}

export default function Team({ data }: { data: TeamData }) {
  const { summary, members } = data

  return (
    <div className="animate-fadeUp">
      {/* Summary stat cards */}
      <div className="mb-[18px] grid grid-cols-1 gap-[15px] sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="TOTAL MEMBERS"
          value={String(summary.totalMembers)}
          iconBg="#EFF6FF"
          icon={<Users size={15} strokeWidth={2} className="text-[#2563EB]" />}
        />
        <StatCard
          label="ONLINE NOW"
          value={String(summary.online)}
          iconBg="#F0FDF4"
          icon={<Wifi size={15} strokeWidth={2} className="text-[#16A34A]" />}
        />
        <StatCard
          label="ON LEAVE"
          value={String(summary.onLeave)}
          iconBg="#FFFBEB"
          icon={<Plane size={15} strokeWidth={2} className="text-[#D97706]" />}
        />
        <StatCard
          label="TEAMS"
          value={String(summary.teams)}
          iconBg="#F5F3FF"
          icon={<Network size={15} strokeWidth={2} className="text-[#7C3AED]" />}
        />
      </div>

      {/* Directory header */}
      <div className="mb-[14px]">
        <div className="text-[14px] font-extrabold text-navy">Team Directory</div>
        <div className="mt-[2px] text-[11px] text-[#94A3B8]">
          {members.length} {members.length === 1 ? 'member' : 'members'} across {summary.teams} teams
        </div>
      </div>

      {/* Member cards */}
      <div className="grid grid-cols-1 gap-[15px] md:grid-cols-2 xl:grid-cols-3">
        {members.map((m) => {
          const st = STATUS[m.status]
          return (
            <div
              key={m.id}
              className="hover-card flex flex-col rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)]"
            >
              {/* Header: avatar + name + status */}
              <div className="flex items-start gap-3">
                <div className="relative flex-shrink-0">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ background: m.color }}
                  >
                    {m.initials}
                  </div>
                  <span
                    className="absolute -bottom-[1px] -right-[1px] h-[10px] w-[10px] rounded-full border-2 border-white"
                    style={{ background: st.dot }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-extrabold text-navy">{m.name}</div>
                  <div className="mt-[1px] truncate text-[11.5px] text-[#64748B]">{m.jobTitle}</div>
                </div>
                <div
                  className="flex flex-shrink-0 items-center gap-[5px] rounded-[10px] px-2 py-[3px] text-[10px] font-bold"
                  style={{ background: st.bg, color: st.text }}
                >
                  <span className="h-[6px] w-[6px] rounded-full" style={{ background: st.dot }} />
                  {st.label}
                </div>
              </div>

              {/* Role pill + meta */}
              <div className="mt-[14px] flex flex-wrap items-center gap-[6px]">
                <span className="rounded-[8px] bg-[#EEF2F7] px-[9px] py-[3px] text-[10.5px] font-bold text-[#475569]">
                  {m.role}
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  {m.department} · {m.team}
                </span>
              </div>

              {/* Active tasks + capacity */}
              <div className="mt-[14px]">
                <div className="mb-[6px] flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#64748B]">Active tasks</span>
                  <span className="text-[11.5px] font-bold text-[#334155]">{m.activeTasks}</span>
                </div>
                <div className="h-[6px] overflow-hidden rounded-[3px] bg-[#EEF2F7]">
                  <div
                    className="h-full rounded-[3px]"
                    style={{ width: `${m.capacityPct}%`, background: m.color }}
                  />
                </div>
                <div className="mt-1 text-[10.5px] text-[#94A3B8]">{m.capacityPct}% capacity</div>
              </div>

              {/* Email */}
              <div className="mt-[14px] border-t border-[#F1F5F9] pt-[12px] text-[11px] text-[#94A3B8]">
                {m.email}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
