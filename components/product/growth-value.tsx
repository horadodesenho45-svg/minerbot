import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { formatGrowth, growthTone } from '@/lib/format'
import { cn } from '@/lib/utils'

export function GrowthValue({
  pct,
  tenX,
  className,
}: {
  pct: number | null
  tenX: boolean | null
  className?: string
}) {
  const tone = growthTone(pct, tenX)
  const Icon = tone === 'up' ? ArrowUpRight : tone === 'down' ? ArrowDownRight : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-medium tabular',
        tone === 'up' && 'text-positive',
        tone === 'down' && 'text-negative',
        (tone === 'flat' || tone === 'na') && 'text-muted-foreground',
        className,
      )}
    >
      {tone !== 'na' && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      {formatGrowth(pct, tenX)}
    </span>
  )
}
