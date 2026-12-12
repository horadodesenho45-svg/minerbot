import Link from 'next/link'
import { ProductThumb } from '@/components/product/product-thumb'
import { GrowthValue } from '@/components/product/growth-value'
import { ScoreBadge } from '@/components/score/score-badge'
import type { RankedProduct } from '@/lib/data/types'
import { formatBRL, formatInt } from '@/lib/format'

export function RankedList({ items }: { items: RankedProduct[] }) {
  return (
    <ol className="flex flex-col">
      {items.map(({ product, entry, score }) => (
        <li key={`${entry.ranking}-${product.id}`}>
          <Link
            href={`/produto/${product.id}`}
            className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
          >
            <span className="w-6 shrink-0 text-center font-mono text-xs text-muted-foreground tabular">
              {entry.rank}
            </span>
            <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-9" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm text-foreground group-hover:text-primary">
                {product.name}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {product.categoryLabel} · {formatInt(entry.estimatedUnits, true)} un.
              </span>
            </div>
            <ScoreBadge score={score} className="hidden sm:inline-flex" />
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="text-sm font-medium text-foreground tabular">
                {formatBRL(entry.estimatedRevenueBrl, true)}
              </span>
              <GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} className="text-xs" />
            </div>
          </Link>
        </li>
      ))}
    </ol>
  )
}
