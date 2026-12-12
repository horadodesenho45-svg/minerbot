import type { RankingEntry } from '@/lib/data/types'
import { formatBRL } from '@/lib/format'

const CHANNELS = [
  { key: 'videoRevenueBrl', label: 'Vídeos', color: 'var(--chart-1)' },
  { key: 'liveRevenueBrl', label: 'Lives', color: 'var(--chart-2)' },
  { key: 'showcaseRevenueBrl', label: 'Vitrine', color: 'var(--chart-3)' },
] as const

export function ChannelBreakdown({ entry }: { entry: RankingEntry }) {
  const values = CHANNELS.map((c) => ({ ...c, value: entry[c.key] }))
  const total = values.reduce((s, v) => s + (v.value ?? 0), 0)

  return (
    <div className="flex h-full flex-col gap-3 rounded-lg border border-border bg-background/40 p-3">
      <span className="text-xs text-muted-foreground">Faturamento por canal</span>
      {total > 0 ? (
        <>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            {values.map((v) => (
              <div key={v.key} style={{ width: `${((v.value ?? 0) / total) * 100}%`, background: v.color }} />
            ))}
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {values.map((v) => (
              <li key={v.key} className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: v.color }} aria-hidden="true" />
                <span className="text-muted-foreground">{v.label}</span>
                <span className="ml-auto text-foreground tabular">{formatBRL(v.value, true)}</span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular">
                  {v.value === null ? '—' : `${Math.round((v.value / total) * 100)}%`}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Não disponível</p>
      )}
    </div>
  )
}
