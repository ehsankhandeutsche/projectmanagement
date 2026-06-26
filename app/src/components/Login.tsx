import { useState } from 'react'
import { ArrowRight, Loader2, Lock, Mail } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, type AppUser } from '../api'
import LanguageSwitcher from './LanguageSwitcher'

interface LoginProps {
  onLogin: (user: AppUser) => void
}

const QUICK: { email: string; role: string; badge: string; color: string }[] = [
  { email: 'admin@pearls.test', role: 'super_admin', badge: 'SA', color: '#7C3AED' },
  { email: 'morgan@pearls.test', role: 'project_manager', badge: 'PM', color: '#1B5E88' },
  { email: 'jordan@pearls.test', role: 'team_member', badge: 'TM', color: '#166534' },
]

export default function Login({ onLogin }: LoginProps) {
  const { t } = useTranslation()
  const [email, setEmail] = useState('morgan@pearls.test')
  const [password, setPassword] = useState('password')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const signIn = async (e?: React.FormEvent, presetEmail?: string) => {
    e?.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { user } = await api.login(presetEmail ?? email, password)
      onLogin(user)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex h-screen w-screen items-center justify-center bg-canvas p-5">
      <div className="absolute right-5 top-5">
        <LanguageSwitcher />
      </div>
      <div className="grid w-full max-w-[860px] overflow-hidden rounded-[20px] bg-white shadow-[0_24px_70px_rgba(15,34,64,0.22)] md:grid-cols-2">
        {/* Brand panel with the full logo */}
        <div className="relative hidden flex-col items-center justify-center gap-5 bg-gradient-to-br from-navy via-[#1A3A6B] to-[#0D4F7C] p-10 text-center md:flex">
          <img
            src="/logo-middle-pm.png"
            alt="Pearls Project Management System"
            className="w-[300px] max-w-full rounded-[16px] bg-white/95 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.3)]"
          />
          <div className="text-[13px] leading-relaxed text-white/70">{t('login.brandTagline')}</div>
        </div>

        {/* Sign-in form */}
        <div className="flex flex-col justify-center p-9">
          <div className="mb-1 flex items-center gap-2 md:hidden">
            <img src="/logo-middle-pm.png" alt="Pearls" className="h-12 w-12 rounded-[10px] object-cover shadow" />
            <span className="text-[15px] font-extrabold text-navy">Pearls PM</span>
          </div>
          <div className="text-[22px] font-extrabold text-navy">{t('login.welcomeBack')}</div>
          <div className="mb-6 mt-1 text-[12.5px] text-[#94A3B8]">{t('login.subtitle')}</div>

          <form onSubmit={signIn} className="flex flex-col gap-3">
            <label className="text-[11px] font-bold tracking-[0.4px] text-[#64748B]">{t('login.email')}</label>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[9px] border border-[#E5E9F0] bg-[#F8FAFC] py-[10px] pl-9 pr-3 text-[13px] text-[#334155] outline-none focus:border-gold"
                placeholder={t('login.emailPlaceholder')}
              />
            </div>

            <label className="mt-1 text-[11px] font-bold tracking-[0.4px] text-[#64748B]">{t('login.password')}</label>
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[9px] border border-[#E5E9F0] bg-[#F8FAFC] py-[10px] pl-9 pr-3 text-[13px] text-[#334155] outline-none focus:border-gold"
                placeholder="••••••••"
              />
            </div>

            {error && <div className="mt-1 rounded-[8px] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex items-center justify-center gap-2 rounded-[9px] bg-navy py-[11px] text-[13px] font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
              {t('login.signIn')}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[10.5px] font-semibold tracking-wide text-[#94A3B8]">
            <span className="h-px flex-1 bg-[#EEF2F7]" /> {t('login.quickRolePreview')}{' '}
            <span className="h-px flex-1 bg-[#EEF2F7]" />
          </div>
          <div className="flex flex-col gap-2">
            {QUICK.map((q) => (
              <button
                key={q.email}
                disabled={loading}
                onClick={() => {
                  setEmail(q.email)
                  void signIn(undefined, q.email)
                }}
                className="flex items-center gap-3 rounded-[9px] border border-[#E5E9F0] bg-white px-3 py-2 text-left transition-colors hover:bg-[#F8FAFC] disabled:opacity-60"
              >
                <div
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                  style={{ background: q.color }}
                >
                  {q.badge}
                </div>
                <span className="text-[12.5px] font-semibold text-[#334155]">{t(`role.${q.role}`)}</span>
                <ArrowRight size={13} className="ml-auto text-[#94A3B8]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
