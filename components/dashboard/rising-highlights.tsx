import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { GrowthValue } from '@/components/product/growth-value'
import { ProductThumb } from '@/components/product/product-thumb'
import type { RankedProduct } from '@/lib/data/types'
import { formatBRL, formatInt, formatPct } from '@/lib/format'

export function RisingHighlights({ items }: { items: RankedProduct[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(({ product, entry }, i) => (
        <li
          key={product.id}
          className="animate-in fade-in slide-in-from-bottom-1 fill-mode-both duration-500"
          style={{ animationDelay: `${120 + i * 50}ms` }}
        >
          <Link
            href={`/produto/${product.id}`}
            className="flex h-full flex-col gap-3 rounded-lg border border-border bg-background/40 p-3 transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:border-primary focus-visible:outline-none"
          >
            <div className="flex items-start gap-3">
              <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-9" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="line-clamp-2 text-sm leading-snug text-foreground">{product.name}</span>
                <span className="truncate text-xs text-muted-foreground">{product.categoryLabel}</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} className="text-sm" />
              <Badge variant="outline" className="font-mono text-muted-foreground tabular">
                #{entry.rank}
              </Badge>
            </div>
            <dl className="grid grid-cols-3 gap-2 border-t border-border pt-2 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Faturamento</dt>
                <dd className="text-foreground tabular">{formatBRL(entry.estimatedRevenueBrl, true)}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Comissão</dt>
                <dd className="text-foreground tabular">{formatPct(entry.commissionPct)}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Criadores</dt>
                <dd className="text-foreground tabular">{formatInt(entry.creators)}</dd>
              </div>
            </dl>
          </Link>
        </li>
      ))}
    </ul>
  )
}
