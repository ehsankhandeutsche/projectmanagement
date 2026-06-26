import { BookOpen, ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * In-app User Guide. The documentation is a self-contained HTML page
 * (with its own layout/styling) served from /public, embedded here in an
 * iframe so it renders untouched while staying inside the app shell.
 */
export default function UserGuide() {
  const { t } = useTranslation()
  return (
    <div className="animate-fadeUp flex flex-col" style={{ height: 'calc(100vh - 130px)' }}>
      <div className="mb-3 flex flex-shrink-0 items-center justify-between">
        <div className="flex items-center gap-[10px]">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EFF6FF]">
            <BookOpen size={18} strokeWidth={2} className="text-[#2563EB]" />
          </div>
          <div>
            <div className="text-[14px] font-extrabold text-navy">{t('guide.title')}</div>
            <div className="text-[11px] text-[#94A3B8]">{t('guide.subtitle')}</div>
          </div>
        </div>
        <a
          href="/user-guide.html"
          target="_blank"
          rel="noreferrer"
          className="flex cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#E5E9F0] bg-white px-[14px] py-2 text-[12px] font-medium text-[#334155]"
        >
          <ExternalLink size={13} strokeWidth={2} className="text-[#64748B]" />
          {t('guide.openNewTab')}
        </a>
      </div>
      <div className="flex-1 overflow-hidden rounded-[13px] border border-[#EEF2F7] bg-white shadow-[0_1px_5px_rgba(0,0,0,0.06)]">
        <iframe title="ProjectHub User Guide" src="/user-guide.html" className="h-full w-full border-0" />
      </div>
    </div>
  )
}
