import type { LucideIcon } from 'lucide-react'

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  delay = 0,
}: {
  label: string
  value: string
  hint: React.ReactNode
  icon: LucideIcon
  delay?: number
}) {
  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 animate-in fade-in slide-in-from-bottom-1 fill-mode-both duration-500"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <span className="text-2xl font-semibold tracking-tight text-foreground tabular">{value}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>
    </div>
  )
}
