import { useEffect, useRef, useState } from 'react'
import { Check, Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGS, type Lang } from '../i18n'

const SHORT: Record<Lang, string> = { en: 'EN', de: 'DE', uk: 'UK', ru: 'RU' }

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = (i18n.language.split('-')[0] as Lang) || 'en'

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [])

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        title={t('language.label')}
        className="top-btn flex h-[38px] items-center gap-[6px] rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] px-[10px] transition-[background]"
      >
        <Globe size={16} strokeWidth={2} className="text-[#64748B]" />
        <span className="text-[12px] font-bold text-[#334155]">{SHORT[current] ?? 'EN'}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-[200] w-[180px] animate-dropIn rounded-[12px] border border-[#E5E9F0] bg-white p-[6px] shadow-[0_12px_40px_rgba(0,0,0,0.13)]">
          <div className="px-[10px] pb-1 pt-[6px] text-[10px] font-bold tracking-[0.6px] text-[#94A3B8]">
            {t('language.label').toUpperCase()}
          </div>
          {LANGS.map((lng) => (
            <div
              key={lng}
              onClick={() => {
                void i18n.changeLanguage(lng)
                setOpen(false)
              }}
              className="role-item flex cursor-pointer items-center justify-between rounded-[8px] px-[10px] py-2 transition-[background]"
              style={{ background: current === lng ? '#F1F5F9' : 'transparent' }}
            >
              <span className="text-[12.5px] font-semibold text-[#334155]">{t(`language.${lng}`)}</span>
              {current === lng && <Check size={14} strokeWidth={2.5} className="text-[#16A34A]" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
