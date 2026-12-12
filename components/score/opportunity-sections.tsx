import Link from 'next/link'
import type { RankedProduct } from '@/lib/data/types'
import { buildOpportunitySections, flagsFor } from '@/lib/score/opportunities'
import { formatBRL } from '@/lib/format'
import { ProductThumb } from '@/components/product/product-thumb'
import { GrowthValue } from '@/components/product/growth-value'
import { ScoreBadge } from './score-badge'

function OpportunityRow({ item }: { item: RankedProduct }) {
  const { product, entry } = item
  const flags = flagsFor(item)
  return (
    <li>
      <Link
        href={`/produto/${product.id}`}
        className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
      >
        <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-9" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm text-foreground">{product.name}</span>
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="tabular">{formatBRL(entry.estimatedRevenueBrl, true)}</span>
            <GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} />
            {entry.avgPriceBrl !== null && <span className="tabular">{formatBRL(entry.avgPriceBrl)}</span>}
            {flags.unknownAvailability && <span>Disponibilidade não confirmada</span>}
            {flags.unknownCommission && <span>Comissão não informada</span>}
          </span>
        </div>
        <ScoreBadge score={item.score} />
      </Link>
    </li>
  )
}

export function OpportunitySections({ items }: { items: RankedProduct[] }) {
  const sections = buildOpportunitySections(items).filter((s) => s.items.length > 0)
  if (sections.length === 0) return null
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {sections.map((s) => (
        <section key={s.key} aria-labelledby={`opp-${s.key}`} className="flex flex-col rounded-xl border border-border bg-card">
          <header className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
            <h2 id={`opp-${s.key}`} className="text-sm font-medium text-foreground">
              {s.title}
            </h2>
            <p className="text-xs text-muted-foreground">{s.description}</p>
          </header>
          <ul className="flex flex-col p-2">
            {s.items.map((item) => (
              <OpportunityRow key={item.product.id} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
