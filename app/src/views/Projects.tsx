import { Check, ListFilter } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, type ProjectCard } from '../api'
import { useFetch } from '../hooks'
import { ErrorState, Loading } from '../components/StateView'
import { longDate } from '../i18n/format'

function MilestoneTimeline({ project }: { project: ProjectCard }) {
  const { milestones, color } = project
  const theme = color || '#1B2D4F'
  const activeColor = '#C8A84B'
  const lineColor = (i: number) => (milestones[i].state !== 'todo' ? theme : '#E2E8F0')
  const trailingThemed = milestones.length > 0 && milestones[milestones.length - 1].state !== 'todo'

  return (
    <div className="relative flex flex-1 items-center">
      <div className="h-[2px] flex-1" style={{ background: milestones.length ? lineColor(0) : '#E2E8F0' }} />
      {milestones.map((m, i) => (
        <div key={m.label + i} className="contents">
          <div className="relative z-[1] mx-[-1px] flex flex-shrink-0 flex-col items-center">
            {m.state === 'done' && (
              <div
                className="flex h-[22px] w-[22px] items-center justify-center rounded-full"
                style={{ background: theme, border: `2px solid ${theme}` }}
              >
                <Check size={10} strokeWidth={3.5} className="text-white" />
              </div>
            )}
            {m.state === 'active' && (
              <div
                className="flex h-[22px] w-[22px] animate-pulse-gold items-center justify-center rounded-full"
                style={{ background: activeColor }}
              >
                <div className="h-[7px] w-[7px] rounded-full bg-white" />
              </div>
            )}
            {m.state === 'todo' && <div className="h-[22px] w-[22px] rounded-full border-2 border-[#CBD5E1] bg-white" />}
            <div
              className="mt-1 whitespace-nowrap text-[9px]"
              style={{
                color: m.state === 'todo' ? '#94A3B8' : m.state === 'active' ? activeColor : theme,
                fontWeight: m.state === 'todo' ? 400 : m.state === 'active' ? 700 : 600,
              }}
            >
              {m.label}
              {m.state === 'active' && ' ●'}
            </div>
          </div>
          <div
            className="h-[2px] flex-1"
            style={{ background: i < milestones.length - 1 ? lineColor(i + 1) : trailingThemed ? theme : '#E2E8F0' }}
          />
        </div>
      ))}
    </div>
  )
}

export default function Projects() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, refetch } = useFetch(() => api.projects(), [])

  if (loading) return <Loading />
  if (error || !data) return <ErrorState message={error ?? t('common.noData')} onRetry={refetch} />

  const projects = data.projects

  return (
    <div className="animate-fadeUp">
      <div className="mb-[18px] flex items-center justify-between">
        <div className="text-[13px] text-[#64748B]">
          {t('projects.showing')} <strong className="text-[#334155]">{projects.length}</strong>{' '}
          {t('projects.activeProjects')}
        </div>
        <div className="flex gap-[10px]">
          <button className="flex cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#E5E9F0] bg-white px-[14px] py-2 text-[12px] font-medium text-[#334155]">
            <ListFilter size={13} strokeWidth={2} className="text-[#64748B]" />
            {t('projects.filter')}
          </button>
          <button className="cursor-pointer rounded-[8px] bg-navy px-4 py-2 text-[12px] font-bold text-white">
            {t('projects.newProject')}
          </button>
        </div>
      </div>

      {projects.map((p) => (
        <div
          key={p.id}
          className="hover-card mb-[14px] grid grid-cols-1 items-start gap-[26px] rounded-[14px] bg-white p-[22px] shadow-[0_1px_5px_rgba(0,0,0,0.06)] lg:grid-cols-[2fr_1fr_1fr]"
          style={{ border: `1px solid ${p.faded ? '#EEF2F7' : p.statusBg}`, opacity: p.faded ? 0.85 : 1 }}
        >
          {/* Left: overview + timeline */}
          <div>
            <div className="mb-[14px] flex items-center gap-3">
              <div
                className="flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-[11px] text-[11px] font-extrabold text-white"
                style={{ background: `linear-gradient(135deg, ${p.color}, ${p.color}cc)` }}
              >
                {p.code}
              </div>
              <div className="flex-1">
                <div className="text-[14px] font-extrabold text-navy">{p.name}</div>
                <div className="text-[11.5px] text-[#94A3B8]">
                  {p.category ? `${p.category} · ` : ''}
                  {t('projects.pm', { name: p.pmName })}
                </div>
              </div>
              <div
                className="flex-shrink-0 rounded-[10px] px-[11px] py-1 text-[11px] font-bold"
                style={{ background: p.statusBg, color: p.statusColor }}
              >
                {t(`status.${p.statusKey}`)}
              </div>
            </div>

            <div className="mb-[14px]">
              <div className="mb-[6px] flex justify-between">
                <span className="text-[11.5px] text-[#64748B]">{t('projects.progress')}</span>
                <span className="text-[11.5px] font-extrabold" style={{ color: p.progressColor }}>
                  {p.progress}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-[4px] bg-[#EEF2F7]">
                <div
                  className="h-full rounded-[4px]"
                  style={{ width: `${p.progress}%`, background: `linear-gradient(90deg, ${p.barFrom}, ${p.barTo})` }}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center border-t border-[#F1F5F9] pt-[14px]">
              <MilestoneTimeline project={p} />
            </div>
          </div>

          {/* Middle: budget */}
          <div className="border-l border-[#F1F5F9] pl-6">
            <div className="mb-[10px] text-[10.5px] font-bold tracking-[0.5px] text-[#94A3B8]">
              {t('projects.budgetTracker')}
            </div>
            <div className="text-[22px] font-black text-navy">{p.budget.used}</div>
            <div className="mb-[10px] text-[11px] text-[#94A3B8]">
              {t('projects.ofAllocated', { total: p.budget.total })}
            </div>
            <div className="mb-[6px] h-2 overflow-hidden rounded-[4px] bg-[#EEF2F7]">
              <div
                className="h-full rounded-[4px]"
                style={{ width: `${p.budget.pct}%`, background: `linear-gradient(90deg, ${p.barFrom}, ${p.barTo})` }}
              />
            </div>
            <div className="text-[11px] font-semibold" style={{ color: p.statusColor }}>
              {t('projects.budgetNote', { pct: p.budget.pct, remaining: p.budget.remaining })}
            </div>
            <div className="mt-3 text-[11px] text-[#64748B]">
              {t('projects.due')} <strong>{longDate(p.budget.dueDate, i18n.language)}</strong>
            </div>
          </div>

          {/* Right: team */}
          <div className="border-l border-[#F1F5F9] pl-6">
            <div className="mb-[10px] text-[10.5px] font-bold tracking-[0.5px] text-[#94A3B8]">{t('projects.team')}</div>
            <div className="flex flex-col gap-2">
              {p.team.map((member, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div
                    className="flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                    style={{ background: member.color }}
                  >
                    {member.initials}
                  </div>
                  <span className="text-[12px] text-[#334155]">
                    {member.name} <span className="text-[#94A3B8]">· {member.isLead ? t('projects.lead') : member.jobTitle}</span>
                  </span>
                </div>
              ))}
              {p.note && (
                <div
                  className="mt-[6px] rounded-[8px] px-[10px] py-[7px] text-[11px] font-semibold leading-[1.4]"
                  style={{ background: p.note.bg, color: p.note.color }}
                >
                  {p.note.key === 'paused' ? t('projects.notePaused') : t('projects.noteDeadlineRisk')}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
