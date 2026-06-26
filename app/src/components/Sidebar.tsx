import { BarChart3, BookOpen, ChevronsLeft, Folder, Kanban, LayoutGrid, Settings, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppUser } from '../api'
import type { ModuleId } from '../types'

interface SidebarProps {
  collapsed: boolean
  module: ModuleId
  user: AppUser
  onNavigate: (m: ModuleId) => void
  onToggleCollapse: () => void
}

const NAV: { id: ModuleId; Icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', Icon: LayoutGrid },
  { id: 'projects', Icon: Folder },
  { id: 'tasks', Icon: Kanban },
  { id: 'team', Icon: Users },
  { id: 'reports', Icon: BarChart3 },
  { id: 'guide', Icon: BookOpen },
]

export default function Sidebar({ collapsed, module, user, onNavigate, onToggleCollapse }: SidebarProps) {
  const { t } = useTranslation()
  const expanded = !collapsed

  return (
    <aside
      className="z-20 flex flex-shrink-0 flex-col overflow-hidden bg-navy shadow-[2px_0_12px_rgba(0,0,0,0.15)] transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
      style={{ width: collapsed ? '72px' : '240px' }}
    >
      {/* Logo */}
      <div className="flex min-h-[68px] flex-shrink-0 items-center gap-[11px] border-b border-white/[0.07] px-[14px] py-4">
        <div className="h-[38px] w-[38px] flex-shrink-0 overflow-hidden rounded-full bg-navy-deep shadow-[0_0_0_2px_#C8A84B]">
          <img src="/logo-middle-pm.png" alt="PPMS Logo" className="h-full w-full object-cover" />
        </div>
        {expanded && (
          <div className="animate-slideIn overflow-hidden">
            <div className="whitespace-nowrap text-[13px] font-extrabold leading-[1.2] tracking-[0.6px] text-white">
              {t('common.appName').toUpperCase()}
            </div>
            <div className="whitespace-nowrap text-[9.5px] font-bold tracking-[1px] text-gold">
              {t('common.appNameSub').toUpperCase()}
            </div>
          </div>
        )}
      </div>

      {/* Role badge */}
      {expanded && (
        <div className="mx-3 mt-3 animate-slideIn rounded-[9px] border border-white/[0.08] bg-white/[0.06] px-3 py-[9px]">
          <div className="mb-[3px] text-[9.5px] font-semibold tracking-[0.7px] text-[#7A90A8]">{t('nav.signedInAs')}</div>
          <div className="flex items-center gap-2">
            <div
              className="flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-full text-[8.5px] font-extrabold text-white"
              style={{ background: user.roleColor }}
            >
              {user.roleBadge}
            </div>
            <div className="whitespace-nowrap text-[12px] font-semibold text-[#E2EAF4]">{user.name}</div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-[2px] overflow-y-auto overflow-x-hidden px-2 pb-2 pt-[14px]">
        {NAV.map(({ id, Icon }) => {
          const active = module === id
          return (
            <div
              key={id}
              onClick={() => onNavigate(id)}
              className="nav-item flex cursor-pointer items-center gap-[10px] rounded-[9px] px-[11px] py-[10px]"
              style={{ background: active ? 'rgba(200,168,75,0.15)' : 'transparent' }}
            >
              <Icon size={17} strokeWidth={2} className="flex-shrink-0" style={{ color: active ? '#C8A84B' : '#7A90A8' }} />
              {expanded && (
                <span
                  className="whitespace-nowrap text-[13px]"
                  style={{ color: active ? '#C8A84B' : '#B0C4D8', fontWeight: active ? 600 : 400 }}
                >
                  {t(`nav.${id}`)}
                </span>
              )}
            </div>
          )
        })}

        {/* Divider */}
        <div className="mx-1 my-[10px] h-px bg-white/[0.06]" />

        {/* Settings */}
        <div className="subnav-item flex cursor-pointer items-center gap-[10px] rounded-[9px] px-[11px] py-[10px] transition-[background] duration-150">
          <Settings size={17} strokeWidth={2} className="flex-shrink-0 text-[#7A90A8]" />
          {expanded && <span className="whitespace-nowrap text-[13px] text-[#7A90A8]">{t('nav.settings')}</span>}
        </div>
      </nav>

      {/* Collapse toggle */}
      <div
        onClick={onToggleCollapse}
        className="flex cursor-pointer items-center border-t border-white/[0.07] px-[18px] py-[13px]"
        style={{ justifyContent: expanded ? 'flex-end' : 'center' }}
      >
        <ChevronsLeft
          size={15}
          strokeWidth={2.5}
          className="flex-shrink-0 text-[#7A90A8] transition-transform duration-300 ease-out"
          style={{ transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </div>
    </aside>
  )
}
