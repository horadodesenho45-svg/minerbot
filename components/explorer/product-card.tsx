'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { GrowthValue } from '@/components/product/growth-value'
import { ProductThumb } from '@/components/product/product-thumb'
import { AvailabilityBadge } from '@/components/product/availability-badge'
import { AnalyzeButton, CreateVideoButton, FavoriteButton } from '@/components/product/product-actions'
import { ScoreBadge } from '@/components/score/score-badge'
import type { RankedProduct } from '@/lib/data/types'
import { formatBRL, formatInt, formatPct } from '@/lib/format'

export function ProductCard({ item, showPeriod = false }: { item: RankedProduct; showPeriod?: boolean }) {
  const { product, entry, earningPerSaleBrl } = item
  const stats = [
    { label: 'Faturamento', value: formatBRL(entry.estimatedRevenueBrl, true) },
    { label: 'Vendas', value: formatInt(entry.estimatedUnits, true) },
    { label: 'Preço médio', value: formatBRL(entry.avgPriceBrl) },
    { label: 'Comissão', value: formatPct(entry.commissionPct) },
    { label: 'Ganho/venda', value: formatBRL(earningPerSaleBrl) },
    { label: 'Criadores', value: formatInt(entry.creators) },
  ]
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
      <div className="flex items-start gap-3">
        <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-12" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link
            href={`/produto/${product.id}`}
            className="line-clamp-2 text-sm leading-snug font-medium text-foreground hover:text-primary focus-visible:text-primary focus-visible:outline-none"
          >
            {product.name}
          </Link>
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-xs text-muted-foreground">{product.categoryLabel}</span>
            <AvailabilityBadge availability={product.availability} className="h-4 px-1.5 text-[10px]" />
          </span>
        </div>
        <FavoriteButton productId={product.id} productName={product.name} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="font-mono text-muted-foreground tabular">
          #{entry.rank}
        </Badge>
        {showPeriod && (
          <Badge variant="secondary" className="text-muted-foreground">
            {entry.windowDays} dias
          </Badge>
        )}
        <ScoreBadge score={item.score} showLabel />
        <GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} className="ml-auto text-sm" />
      </div>

      <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5 border-t border-border pt-3 text-xs">
        {stats.map((s) => (
          <div key={s.label} className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="truncate text-foreground tabular">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex items-center gap-2">
        <AnalyzeButton productId={product.id} />
        <div className="flex-1" />
        <CreateVideoButton productId={product.id} />
      </div>
    </article>
  )
}
