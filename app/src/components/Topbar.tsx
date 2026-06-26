import { useEffect, useRef, useState } from 'react'
import { Bell, ChevronDown, LogOut, Search, Settings, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, type AppUser, type NotificationData } from '../api'
import { useFetch } from '../hooks'
import { relativeTime } from '../i18n/format'
import LanguageSwitcher from './LanguageSwitcher'

interface TopbarProps {
  title: string
  subtitle: string
  user: AppUser
  onSwitchUser: (u: AppUser) => void
  onLogout: () => void
}

type DropdownId = 'role' | 'notif' | 'profile' | null

export default function Topbar({ title, subtitle, user, onSwitchUser, onLogout }: TopbarProps) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState<DropdownId>(null)
  const ref = useRef<HTMLDivElement>(null)

  const { data: usersData } = useFetch(() => api.users(), [])
  const { data: notif } = useFetch<NotificationData>(() => api.notifications(user.id), [user.id])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [])

  const toggle = (d: Exclude<DropdownId, null>) => (e: React.MouseEvent) => {
    e.stopPropagation()
    setOpen((cur) => (cur === d ? null : d))
  }

  const switchable = usersData?.users ?? []
  const unread = notif?.unread ?? 0

  return (
    <header
      ref={ref}
      className="z-10 flex h-16 flex-shrink-0 items-center gap-[14px] border-b border-[#E5E9F0] bg-white pl-[22px] pr-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]"
    >
      {/* Page title */}
      <div className="min-w-0 flex-1">
        <div className="whitespace-nowrap text-[16px] font-extrabold leading-[1.2] text-navy">{title}</div>
        <div className="mt-px overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-[#94A3B8]">
          {subtitle}
        </div>
      </div>

      {/* Search */}
      <div className="relative flex-shrink-0">
        <Search
          size={14}
          strokeWidth={2}
          className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-[#94A3B8]"
        />
        <input
          type="text"
          placeholder={t('topbar.searchPlaceholder')}
          className="w-[210px] rounded-[9px] border border-[#E5E9F0] bg-[#F8FAFC] py-2 pl-8 pr-[14px] text-[12.5px] text-[#334155] outline-none transition-colors focus:border-[#C8A84B]"
        />
      </div>

      {/* Language */}
      <LanguageSwitcher />

      {/* Notifications */}
      <div className="relative flex-shrink-0">
        <button
          onClick={toggle('notif')}
          className="top-btn relative flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] transition-[background]"
        >
          <Bell size={16} strokeWidth={2} className="text-[#64748B]" />
          {unread > 0 && (
            <span className="absolute right-[7px] top-[7px] h-[7px] w-[7px] rounded-full border-[1.5px] border-white bg-[#EF4444]" />
          )}
        </button>
        {open === 'notif' && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-[200] w-[310px] animate-dropIn overflow-hidden rounded-[13px] border border-[#E5E9F0] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.13)]">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] px-4 py-[13px]">
              <span className="text-[13.5px] font-bold text-navy">{t('topbar.notifications')}</span>
              {unread > 0 && (
                <span className="rounded-[10px] bg-[#EF4444] px-[7px] py-[2px] text-[10px] font-bold text-white">
                  {t('topbar.newCount', { count: unread })}
                </span>
              )}
            </div>
            <div className="py-[6px]">
              {(notif?.items ?? []).map((n, i) => (
                <div
                  key={i}
                  className="mx-2 my-1 cursor-pointer rounded-r-[8px] px-[14px] py-[10px]"
                  style={{ background: n.bg, borderLeft: `3px solid ${n.accent}` }}
                >
                  <div className="text-[12.5px] font-semibold text-navy">{n.title}</div>
                  <div className="mt-[2px] text-[11.5px] text-[#64748B]">{n.body}</div>
                  <div className="mt-1 text-[10.5px] text-[#94A3B8]">{relativeTime(n.at, i18n.language)}</div>
                </div>
              ))}
              {(notif?.items.length ?? 0) === 0 && (
                <div className="px-4 py-6 text-center text-[12px] text-[#94A3B8]">{t('topbar.allCaughtUp')}</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Role Switcher */}
      <div className="relative flex-shrink-0">
        <button
          onClick={toggle('role')}
          className="top-btn flex items-center gap-2 rounded-[9px] border border-[#E5E9F0] bg-[#F8FAFC] py-[6px] pl-2 pr-[11px] transition-[background]"
        >
          <div
            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
            style={{ background: user.roleColor }}
          >
            {user.roleBadge}
          </div>
          <span className="whitespace-nowrap text-[12.5px] font-semibold text-[#334155]">{t(`role.${user.role}`)}</span>
          <ChevronDown size={11} strokeWidth={2.5} className="text-[#94A3B8]" />
        </button>
        {open === 'role' && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-[200] w-[230px] animate-dropIn rounded-[12px] border border-[#E5E9F0] bg-white p-[6px] shadow-[0_12px_40px_rgba(0,0,0,0.13)]">
            <div className="px-[10px] pb-1 pt-[6px] text-[10px] font-bold tracking-[0.6px] text-[#94A3B8]">
              {t('topbar.switchRole')}
            </div>
            {switchable.map((u) => (
              <div
                key={u.id}
                onClick={() => {
                  onSwitchUser(u)
                  setOpen(null)
                }}
                className="role-item flex cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-2 transition-[background]"
                style={{ background: u.id === user.id ? '#F1F5F9' : 'transparent' }}
              >
                <div
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                  style={{ background: u.roleColor }}
                >
                  {u.roleBadge}
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#334155]">{t(`role.${u.role}`)}</div>
                  <div className="text-[10.5px] text-[#94A3B8]">{u.name}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profile */}
      <div className="relative flex-shrink-0">
        <div
          onClick={toggle('profile')}
          className="top-btn flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] py-1 pl-1 pr-[9px] transition-[background]"
        >
          <div
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[8px] text-[11px] font-extrabold text-white"
            style={{ background: user.color }}
          >
            {user.initials}
          </div>
          <div>
            <div className="whitespace-nowrap text-[12px] font-bold leading-[1.2] text-[#334155]">{user.name}</div>
            <div className="text-[10px] leading-[1.2] text-[#94A3B8]">{t(`role.${user.role}`)}</div>
          </div>
          <ChevronDown size={10} strokeWidth={2.5} className="ml-[2px] text-[#94A3B8]" />
        </div>
        {open === 'profile' && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-[200] w-[180px] animate-dropIn rounded-[11px] border border-[#E5E9F0] bg-white p-[6px] shadow-[0_12px_40px_rgba(0,0,0,0.13)]">
            <div className="border-b border-[#F1F5F9] px-[10px] pb-2 pt-1">
              <div className="text-[12px] font-bold text-navy">{user.name}</div>
              <div className="text-[10.5px] text-[#94A3B8]">{user.email}</div>
            </div>
            <div className="dropdown-item mt-1 flex cursor-pointer items-center gap-2 rounded-[7px] px-[10px] py-2 text-[12.5px] text-[#334155] transition-[background]">
              <User size={13} strokeWidth={2} className="text-[#64748B]" />
              {t('topbar.myProfile')}
            </div>
            <div className="dropdown-item flex cursor-pointer items-center gap-2 rounded-[7px] px-[10px] py-2 text-[12.5px] text-[#334155] transition-[background]">
              <Settings size={13} strokeWidth={2} className="text-[#64748B]" />
              {t('topbar.settings')}
            </div>
            <div className="my-1 h-px bg-[#F1F5F9]" />
            <div
              onClick={onLogout}
              className="dropdown-item flex cursor-pointer items-center gap-2 rounded-[7px] px-[10px] py-2 text-[12.5px] text-[#EF4444] transition-[background]"
            >
              <LogOut size={13} strokeWidth={2} className="text-[#EF4444]" />
              {t('topbar.signOut')}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
