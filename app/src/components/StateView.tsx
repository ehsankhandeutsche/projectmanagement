import { AlertCircle, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Shared loading / error states for data-driven views. */
export function Loading({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-[#94A3B8]">
      <Loader2 size={28} className="animate-spin text-navy" />
      <div className="text-[13px]">{label ?? t('common.loading')}</div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#FEF2F2]">
        <AlertCircle size={28} className="text-[#DC2626]" />
      </div>
      <div className="text-[15px] font-bold text-navy">{t('common.loadError')}</div>
      <div className="max-w-[340px] text-[12.5px] leading-relaxed text-[#94A3B8]">{message}</div>
      <div className="mt-1 max-w-[380px] text-[11.5px] leading-relaxed text-[#94A3B8]">
        {t('common.loadErrorHint', { url: 'http://localhost:8000' })}
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 cursor-pointer rounded-[8px] bg-navy px-4 py-2 text-[12px] font-bold text-white"
        >
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}
