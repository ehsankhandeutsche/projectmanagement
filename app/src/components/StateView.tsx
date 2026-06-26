import { AlertCircle, Loader2 } from 'lucide-react'

/** Shared loading / error states for data-driven views. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-[#94A3B8]">
      <Loader2 size={28} className="animate-spin text-navy" />
      <div className="text-[13px]">{label}</div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#FEF2F2]">
        <AlertCircle size={28} className="text-[#DC2626]" />
      </div>
      <div className="text-[15px] font-bold text-navy">Couldn’t load data</div>
      <div className="max-w-[340px] text-[12.5px] leading-relaxed text-[#94A3B8]">{message}</div>
      <div className="mt-1 max-w-[360px] text-[11.5px] leading-relaxed text-[#94A3B8]">
        Make sure the API is running at <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[#475569]">
          http://localhost:8000
        </code> (start it with <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[#475569]">php artisan serve</code>).
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 cursor-pointer rounded-[8px] bg-navy px-4 py-2 text-[12px] font-bold text-white"
        >
          Retry
        </button>
      )}
    </div>
  )
}
