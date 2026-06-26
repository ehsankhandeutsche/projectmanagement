import { Activity, Check, ChevronDown, ChevronUp, Clock, Folder, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, type AppUser, type DashboardData } from '../api'
import { useFetch } from '../hooks'
import { ErrorState, Loading } from '../components/StateView'
import { dueMeta, relativeTime } from '../i18n/format'

function StatCard({
  label,
  value,
  iconBg,
  icon,
  children,
}: {
  label: string
  value: string
  iconBg: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="hover-card flex flex-col gap-[10px] rounded-[13px] border border-[#EEF2F7] bg-white p-[18px_20px] shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold tracking-[0.5px] text-[#64748B]">{label}</span>
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px]" style={{ background: iconBg }}>
          {icon}
        </div>
      </div>
      <div className="text-[32px] font-black leading-none text-navy">{value}</div>
      {children}
    </div>
  )
}

export default function Dashboard({ user }: { user: AppUser }) {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const { data, loading, error, refetch } = useFetch<DashboardData>(() => api.dashboard(user.id), [user.id])

  if (loading) return <Loading />
  if (error || !data) return <ErrorState message={error ?? t('common.noData')} onRetry={refetch} />

  const { stats, myTasks, activity, health, workload } = data

  const toggle = async (id: number) => {
    await api.toggleTask(id)
    refetch()
  }

  return (
    <div className="animate-fadeUp">
      {/* Stat Cards */}
      <div className="mb-[18px] grid grid-cols-1 gap-[15px] sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('dashboard.activeProjects')}
          value={String(stats.activeProjects.value)}
          iconBg="#EFF6FF"
          icon={<Folder size={15} strokeWidth={2} className="text-[#2563EB]" />}
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#22C55E]">
            <ChevronUp size={11} strokeWidth={2.5} />
            {t('dashboard.newThisMonth', { count: stats.activeProjects.newThisMonth })}
          </div>
        </StatCard>

        <StatCard
          label={t('dashboard.dueToday')}
          value={String(stats.dueToday.value)}
          iconBg="#FFF7ED"
          icon={<Clock size={15} strokeWidth={2} className="text-[#EA580C]" />}
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#EA580C]">
            <ChevronDown size={11} strokeWidth={2.5} />
            {t('dashboard.overdue', { count: stats.dueToday.overdue })}
          </div>
        </StatCard>

        <StatCard
          label={t('dashboard.teamMembers')}
          value={String(stats.teamMembers.value)}
          iconBg="#F0FDF4"
          icon={<Users size={15} strokeWidth={2} className="text-[#16A34A]" />}
        >
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#22C55E]">
            <ChevronUp size={11} strokeWidth={2.5} />
            {t('dashboard.onlineNow', { count: stats.teamMembers.online })}
          </div>
        </StatCard>

        <StatCard
          label={t('dashboard.sprintProgress')}
          value={`${stats.sprint.value}%`}
          iconBg="#F5F3FF"
          icon={<Activity size={15} strokeWidth={2} className="text-[#7C3AED]" />}
        >
          <div className="mt-[2px]">
            <div className="h-[5px] overflow-hidden rounded-[3px] bg-[#EEF2F7]">
              <div
                className="h-full rounded-[3px] bg-gradient-to-r from-[#7C3AED] to-[#A855F7]"
                style={{ width: `${stats.sprint.value}%` }}
              />
            </div>
            <div className="mt-1 text-[10.5px] text-[#94A3B8]">
              {stats.sprint.sprintName
                ? t('dashboard.sprintMeta', { name: stats.sprint.sprintName, count: stats.sprint.daysLeft })
                : ''}
            </div>
          </div>
        </StatCard>
      </div>

      {/* My Tasks + Activity Feed */}
      <div className="mb-[18px] grid grid-cols-1 gap-[15px] lg:grid-cols-2">
        {/* My Tasks */}
        <div className="rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
          <div className="mb-[14px] flex items-center justify-between">
            <div>
              <div className="text-[14px] font-extrabold text-navy">{t('dashboard.myTasks')}</div>
              <div className="mt-[2px] text-[11px] text-[#94A3B8]">
                {t('dashboard.ofCompleted', { completed: myTasks.completed, total: myTasks.total })}
              </div>
            </div>
            <button className="cursor-pointer rounded-[8px] bg-navy px-[13px] py-[6px] text-[11.5px] font-bold text-white">
              {t('common.add')}
            </button>
          </div>

          {myTasks.items.length === 0 && (
            <div className="py-6 text-center text-[12px] text-[#94A3B8]">{t('dashboard.noMyTasks')}</div>
          )}

          {myTasks.items.map((task) => (
            <div
              key={task.id}
              onClick={() => toggle(task.id)}
              className="check-item mb-[3px] flex cursor-pointer items-start gap-[10px] rounded-[8px] px-2 py-[9px] transition-[background]"
            >
              <div
                className="mt-px flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-[5px] transition-all"
                style={{
                  border: task.done ? 'none' : '2px solid #CBD5E1',
                  background: task.done ? '#1B2D4F' : 'transparent',
                }}
              >
                {task.done && <Check size={10} strokeWidth={3.5} className="text-white" />}
              </div>
              <div className="flex-1">
                <div
                  className="text-[13px] leading-[1.4]"
                  style={{
                    color: task.done ? '#94A3B8' : '#334155',
                    textDecoration: task.done ? 'line-through' : 'none',
                  }}
                >
                  {task.title}
                </div>
                <div
                  className="mt-[2px] text-[10.5px] font-semibold"
                  style={{ color: task.urgent ? '#EF4444' : '#94A3B8' }}
                >
                  {dueMeta(task.due, task.urgent, t, lng)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Activity Feed */}
        <div className="rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
          <div className="mb-4 text-[14px] font-extrabold text-navy">{t('dashboard.activityFeed')}</div>
          <div className="flex flex-col gap-[14px]">
            {activity.map((a, i) => (
              <div key={i} className="flex items-start gap-[11px]">
                <div
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                  style={{ background: a.color }}
                >
                  {a.initials}
                </div>
                <div className="flex-1">
                  <div className="text-[12.5px] leading-[1.4] text-[#334155]">
                    <strong>{a.name}</strong> {t(`activity.${a.action}`)}{' '}
                    <span className="text-[#2563EB]">“{a.target}”</span>
                  </div>
                  <div className="mt-[3px] text-[10.5px] text-[#94A3B8]">{relativeTime(a.at, lng)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Project Health + Workload */}
      <div className="grid grid-cols-1 gap-[15px] lg:grid-cols-2">
        {/* Project Health */}
        <div className="rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
          <div className="mb-4 text-[14px] font-extrabold text-navy">{t('dashboard.healthMeter')}</div>
          <div className="flex flex-col gap-[13px]">
            {health.map((p) => (
              <div key={p.name} className="flex items-center gap-[10px]">
                <div className="w-[88px] flex-shrink-0 whitespace-nowrap text-[12px] font-medium text-[#334155]">
                  {p.name}
                </div>
                <div className="h-2 flex-1 overflow-hidden rounded-[4px] bg-[#EEF2F7]">
                  <div
                    className="h-full rounded-[4px]"
                    style={{ width: `${p.pct}%`, background: `linear-gradient(90deg, ${p.from}, ${p.to})` }}
                  />
                </div>
                <div className="w-[34px] flex-shrink-0 text-right text-[12px] font-bold" style={{ color: p.valueColor }}>
                  {p.pct}%
                </div>
                <div
                  className="flex-shrink-0 whitespace-nowrap rounded-[10px] px-2 py-[2px] text-[10px] font-bold"
                  style={{ background: p.statusBg, color: p.valueColor }}
                >
                  {t(`status.${p.statusKey}`)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Workload Distribution */}
        <div className="rounded-[13px] border border-[#EEF2F7] bg-white p-5 shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
          <div className="mb-1 text-[14px] font-extrabold text-navy">{t('dashboard.workload')}</div>
          <div className="mb-4 text-[11px] text-[#94A3B8]">{t('dashboard.workloadSub')}</div>
          <div className="flex flex-col gap-[13px]">
            {workload.map((w) =>
              w.you ? (
                <div
                  key={w.id}
                  className="flex items-center gap-[10px] rounded-[9px] border border-[#BFDBFE] bg-[#EFF6FF] px-[10px] py-2"
                >
                  <div
                    className="flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ background: w.color }}
                  >
                    {w.initials}
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex justify-between">
                      <span className="text-[12px] font-bold text-[#1D4ED8]">{t('dashboard.you')}</span>
                      <span className="text-[11px] text-[#64748B]">{t('dashboard.tasksCount', { count: w.tasks })}</span>
                    </div>
                    <div className="h-[6px] overflow-hidden rounded-[3px] bg-[#DBEAFE]">
                      <div className="h-full rounded-[3px] bg-[#2563EB]" style={{ width: `${w.pct}%` }} />
                    </div>
                  </div>
                  <div className="flex-shrink-0 rounded-[6px] bg-[#DBEAFE] px-[7px] py-[2px] text-[10px] font-bold text-[#1D4ED8]">
                    {t(`workloadTag.${w.tagKey}`)}
                  </div>
                </div>
              ) : (
                <div key={w.id} className="flex items-center gap-[10px]">
                  <div
                    className="flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ background: w.color }}
                  >
                    {w.initials}
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex justify-between">
                      <span className="text-[12px] font-medium text-[#334155]">{w.name}</span>
                      <span className="text-[11px] text-[#64748B]">{t('dashboard.tasksCount', { count: w.tasks })}</span>
                    </div>
                    <div className="h-[6px] overflow-hidden rounded-[3px] bg-[#EEF2F7]">
                      <div className="h-full rounded-[3px]" style={{ width: `${w.pct}%`, background: w.color }} />
                    </div>
                  </div>
                  <div
                    className="flex-shrink-0 rounded-[6px] px-[7px] py-[2px] text-[10px] font-bold"
                    style={{ color: w.tagColor, background: w.tagBg }}
                  >
                    {t(`workloadTag.${w.tagKey}`)}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
