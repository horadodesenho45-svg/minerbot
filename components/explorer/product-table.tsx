'use client'

import Link from 'next/link'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { GrowthValue } from '@/components/product/growth-value'
import { ProductThumb } from '@/components/product/product-thumb'
import { AvailabilityBadge } from '@/components/product/availability-badge'
import { CreateVideoButton, FavoriteButton } from '@/components/product/product-actions'
import { ScoreBadge } from '@/components/score/score-badge'
import type { RankedProduct } from '@/lib/data/types'
import { formatBRL, formatInt, formatPct } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SortKey } from './explorer-logic'

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'score', label: 'Score' },
  { key: 'price', label: 'Preço médio' },
  { key: 'revenue', label: 'Faturamento' },
  { key: 'units', label: 'Vendas' },
  { key: 'growth', label: 'Crescimento' },
  { key: 'commission', label: 'Comissão' },
  { key: 'earning', label: 'Ganho/venda' },
  { key: 'creators', label: 'Criadores' },
]

export function ProductTable({
  items,
  sortKey,
  sortDir,
  onSort,
}: {
  items: RankedProduct[]
  sortKey: SortKey
  sortDir: 'asc' | 'desc'
  onSort: (key: SortKey) => void
}) {
  const header = (key: SortKey, label: string, align: 'left' | 'right' = 'right') => {
    const active = sortKey === key
    const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown
    return (
      <th
        key={key}
        scope="col"
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={cn('px-3 py-2.5 font-medium whitespace-nowrap', align === 'right' && 'text-right')}
      >
        <button
          type="button"
          onClick={() => onSort(key)}
          className={cn(
            'inline-flex items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none',
            active && 'text-foreground',
          )}
        >
          {label}
          <Icon className={cn('size-3', !active && 'opacity-50')} aria-hidden="true" />
        </button>
      </th>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[1080px] text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {header('rank', '#', 'left')}
            <th scope="col" className="px-3 py-2.5 text-left font-medium">
              Produto
            </th>
            {COLUMNS.map((c) => header(c.key, c.label))}
            <th scope="col" className="px-3 py-2.5 text-right font-medium">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ product, entry, earningPerSaleBrl, score }) => (
            <tr
              key={`${entry.windowDays}-${product.id}`}
              className="border-b border-border transition-colors last:border-0 hover:bg-secondary/60"
            >
              <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground tabular">{entry.rank}</td>
              <td className="max-w-[320px] px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-9" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link
                      href={`/produto/${product.id}`}
                      className="truncate text-foreground hover:text-primary focus-visible:text-primary focus-visible:outline-none"
                      title={product.name}
                    >
                      {product.name}
                    </Link>
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-xs text-muted-foreground">{product.categoryLabel}</span>
                      <AvailabilityBadge availability={product.availability} className="h-4 px-1.5 text-[10px]" />
                    </span>
                  </div>
                </div>
              </td>
              <td className="px-3 py-2.5 text-right">
                <ScoreBadge score={score} />
              </td>
              <td className="px-3 py-2.5 text-right tabular">{formatBRL(entry.avgPriceBrl)}</td>
              <td className="px-3 py-2.5 text-right font-medium tabular">
                {formatBRL(entry.estimatedRevenueBrl, true)}
              </td>
              <td className="px-3 py-2.5 text-right tabular">{formatInt(entry.estimatedUnits)}</td>
              <td className="px-3 py-2.5 text-right">
                <GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} className="justify-end" />
              </td>
              <td className="px-3 py-2.5 text-right tabular">{formatPct(entry.commissionPct)}</td>
              <td className="px-3 py-2.5 text-right tabular">{formatBRL(earningPerSaleBrl)}</td>
              <td className="px-3 py-2.5 text-right tabular">{formatInt(entry.creators)}</td>
              <td className="px-3 py-2.5">
                <div className="flex items-center justify-end gap-1.5">
                  <FavoriteButton productId={product.id} productName={product.name} />
                  <CreateVideoButton productId={product.id} compact />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
