import { Info } from 'lucide-react'
import type { CatalogMeta, DataWindow } from '@/lib/data/types'
import { formatDate, formatRange } from '@/lib/format'

export function DataSourceNote({
  meta,
  windows,
}: {
  meta: CatalogMeta
  windows: { label: string; window: DataWindow | null }[]
}) {
  return (
    <aside className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
      <div className="flex items-center gap-2 text-foreground">
        <Info className="size-4 text-primary" aria-hidden="true" />
        <span className="text-sm font-medium">Fonte e referência dos dados</span>
      </div>
      <p>
        Todas as métricas são <strong className="font-medium text-foreground">estimativas do {meta.source}</strong>{' '}
        para o mercado {meta.market} em {meta.currency}. Coletado em {formatDate(meta.retrievedOn)}, com dados até{' '}
        {formatDate(meta.dataEnd)}. Sem conexão ao vivo; campos nulos aparecem como “Não disponível”.
      </p>
      <dl className="grid gap-2 sm:grid-cols-3">
        {windows.map(({ label, window }) => (
          <div key={label} className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 px-3 py-2">
            <dt>{label}</dt>
            <dd className="text-foreground tabular">
              {window ? `${window.days} dias · ${formatRange(window.start, window.end)}` : 'Não disponível'}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}
