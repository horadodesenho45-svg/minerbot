import type { GarimpoScore } from '@/lib/score/garimpo-score'
import { cn } from '@/lib/utils'
import { TIER_STROKE } from './tier-style'

const R = 52
const C = 2 * Math.PI * R

export function ScoreRing({ score, className }: { score: GarimpoScore; className?: string }) {
  const value = score.score
  const offset = value === null ? C : C * (1 - value / 100)
  return (
    <div className={cn('relative size-36 shrink-0', className)}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" strokeWidth="8" className="stroke-secondary" />
        {value !== null && score.tier && (
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={offset}
            className={cn('transition-[stroke-dashoffset] duration-700 ease-out', TIER_STROKE[score.tier])}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl leading-none font-semibold tracking-tight text-foreground tabular">
          {value ?? '–'}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">{value === null ? 'sem score' : 'de 100'}</span>
      </div>
    </div>
  )
}
