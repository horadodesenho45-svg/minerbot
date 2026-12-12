import type { GarimpoScore } from '@/lib/score/garimpo-score'
import { cn } from '@/lib/utils'
import { TIER_BADGE } from './tier-style'

export function ScoreBadge({
  score,
  showLabel = false,
  className,
}: {
  score: GarimpoScore
  showLabel?: boolean
  className?: string
}) {
  const insufficient = score.status === 'insufficient' || score.score === null
  const style = TIER_BADGE[insufficient ? 'insufficient' : score.tier!]
  const title = insufficient
    ? `${score.tierLabel}: ${Math.round(score.coverage * 100)}% dos critérios com dados`
    : `Garimpo Score ${score.score}/100 · ${score.tierLabel}`
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border px-2 text-xs font-medium whitespace-nowrap tabular',
        style,
        className,
      )}
    >
      <span className="sr-only">Garimpo Score: </span>
      {insufficient ? (
        <span aria-label="Sem score">–</span>
      ) : (
        <span className="font-semibold">{score.score}</span>
      )}
      {showLabel ? (
        <span className="font-normal">{score.tierLabel}</span>
      ) : (
        insufficient && <span className="font-normal">Dados insuf.</span>
      )}
    </span>
  )
}
