import { CircleAlert, CircleCheck, CircleHelp, CircleMinus } from 'lucide-react'
import { MIN_COVERAGE, SCORE_VERSION, type GarimpoScore, type ReasonTone } from '@/lib/score/garimpo-score'
import { cn } from '@/lib/utils'
import { ScoreBadge } from './score-badge'
import { ScoreRing } from './score-ring'
import { TIER_BAR } from './tier-style'

const TONE_ICON: Record<ReasonTone, { icon: typeof CircleCheck; className: string; label: string }> = {
  positive: { icon: CircleCheck, className: 'text-positive', label: 'Ponto forte' },
  neutral: { icon: CircleMinus, className: 'text-muted-foreground', label: 'Neutro' },
  negative: { icon: CircleAlert, className: 'text-destructive', label: 'Ponto fraco' },
  unknown: { icon: CircleHelp, className: 'text-muted-foreground', label: 'Sem dados' },
}

export function GarimpoScorePanel({ score }: { score: GarimpoScore }) {
  const insufficient = score.status === 'insufficient'
  const barClass = score.tier ? TIER_BAR[score.tier] : 'bg-muted-foreground'
  return (
    <section aria-labelledby="garimpo-score-title" className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-5 border-b border-border p-5 sm:flex-row sm:items-center">
        <ScoreRing score={score} />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="garimpo-score-title" className="text-base font-semibold text-foreground">
              Garimpo Score
            </h2>
            <ScoreBadge score={score} showLabel />
          </div>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            {insufficient
              ? `Só ${Math.round(score.coverage * 100)}% dos critérios têm dados neste período (mínimo ${Math.round(
                  MIN_COVERAGE * 100,
                )}%). Não exibimos uma nota definitiva para não induzir a erro.`
              : `Comparado aos ${score.populationSize} produtos do ranking de ${score.windowDays} dias. A nota reflete a posição relativa do produto em cada critério, não uma garantia de vendas.`}
          </p>
          {insufficient && score.partialScore !== null && (
            <p className="text-xs text-muted-foreground">
              Indicativo parcial com os dados disponíveis: <span className="text-foreground tabular">{score.partialScore}</span>/100
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Cobertura de dados: <span className="text-foreground tabular">{Math.round(score.coverage * 100)}%</span> · Período{' '}
            {score.windowDays} dias · v{SCORE_VERSION}
          </p>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        <div className="flex flex-col gap-4 border-b border-border p-5 lg:border-r lg:border-b-0">
          <h3 className="text-sm font-medium text-foreground">Critérios</h3>
          <ul className="flex flex-col gap-4">
            {score.criteria.map((c) => (
              <li key={c.key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-foreground">{c.label}</span>
                  <span className="text-xs text-muted-foreground tabular">
                    {c.score === null ? (
                      'sem dados'
                    ) : (
                      <>
                        <span className="text-foreground">{c.score === null ? '—' : Math.round(c.score)}</span>/100
                      </>
                    )}
                    {' · peso '}
                    {c.effectiveWeight === null ? `${c.weight}% (redistribuído)` : `${Math.round(c.effectiveWeight)}%`}
                  </span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-secondary"
                  role="meter"
                  aria-label={`${c.label}: ${c.score ?? 'sem dados'}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={c.score ?? 0}
                >
                  {c.score !== null && <div className={cn('h-full rounded-full', barClass)} style={{ width: `${Math.max(c.score, 2)}%` }} />}
                </div>
                <p className="text-xs text-muted-foreground">
                  {c.indicators.map((i) => `${i.label}: ${i.display}`).join(' · ')}
                  {c.note ? ` · ${c.note}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <h3 className="text-sm font-medium text-foreground">Por que essa nota</h3>
          <ul className="flex flex-col gap-3">
            {score.reasons.map((r, idx) => {
              const t = TONE_ICON[r.tone]
              const Icon = t.icon
              return (
                <li key={`${r.criterion}-${idx}`} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
                  <Icon className={cn('mt-0.5 size-4 shrink-0', t.className)} aria-hidden="true" />
                  <span>
                    <span className="sr-only">{t.label}: </span>
                    {r.text}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
            Critérios sem dados não contam como zero: o peso deles é redistribuído entre os demais. Os períodos de 7 e 30 dias são calculados separadamente.
          </p>
        </div>
      </div>
    </section>
  )
}
