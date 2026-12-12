'use client'

import { useMemo, useState } from 'react'
import { LayoutGrid, Rows3, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { RankedProduct, WindowDays } from '@/lib/data/types'
import { formatRange } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  applyFilters,
  applySort,
  countActiveFilters,
  EMPTY_FILTERS,
  SORT_LABELS,
  type Filters,
  type SortKey,
} from './explorer-logic'
import { FilterPanel } from './filter-panel'
import { ProductCard } from './product-card'
import { ProductTable } from './product-table'

const PERIOD_LABELS: Record<WindowDays, string> = {
  30: '30 dias · Mais vendidos',
  7: '7 dias · Em alta',
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: React.ReactNode; ariaLabel?: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-border bg-card p-0.5">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.ariaLabel}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              active ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function ProductExplorer({
  datasets,
  defaultPeriod = 30,
  lockPeriod = false,
  initialQuery = '',
  defaultSort = 'rank',
}: {
  datasets: Partial<Record<WindowDays, RankedProduct[]>>
  defaultPeriod?: WindowDays
  lockPeriod?: boolean
  initialQuery?: string
  defaultSort?: SortKey
}) {
  const [period, setPeriod] = useState<WindowDays>(defaultPeriod)
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS, query: initialQuery })
  const [sortKey, setSortKey] = useState<SortKey>(defaultSort)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSort === 'rank' ? 'asc' : 'desc')
  const [view, setView] = useState<'table' | 'cards'>('table')
  const [showFilters, setShowFilters] = useState(false)

  const source = datasets[period] ?? []
  const window = source[0]?.entry

  const categories = useMemo(() => {
    const map = new Map<string, string>()
    Object.values(datasets).forEach((list) =>
      list?.forEach((p) => p.product.category && map.set(p.product.category, p.product.categoryLabel)),
    )
    return [...map].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
  }, [datasets])

  const results = useMemo(
    () => applySort(applyFilters(source, filters), sortKey, sortDir),
    [source, filters, sortKey, sortDir],
  )

  const activeCount = countActiveFilters(filters)
  const patch = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }))

  const handleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir(key === 'rank' ? 'asc' : 'desc')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="explorer-search" className="sr-only">
            Pesquisar por nome ou categoria
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="explorer-search"
            type="search"
            value={filters.query}
            onChange={(e) => patch({ query: e.target.value })}
            placeholder="Pesquisar por nome ou categoria…"
            className="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!lockPeriod && (
            <Segmented
              label="Período"
              value={period}
              onChange={setPeriod}
              options={([30, 7] as WindowDays[])
                .filter((d) => datasets[d])
                .map((d) => ({ value: d, label: d === 30 ? '30 dias' : '7 dias' }))}
            />
          )}
          <Button
            variant="outline"
            size="sm"
            aria-expanded={showFilters}
            aria-controls="explorer-filters"
            onClick={() => setShowFilters((s) => !s)}
            className={cn(activeCount > 0 && 'border-primary/40')}
          >
            <SlidersHorizontal aria-hidden="true" />
            Filtros
            {activeCount > 0 && (
              <span className="rounded bg-primary px-1.5 text-[10px] text-primary-foreground tabular">
                {activeCount}
              </span>
            )}
          </Button>
          <label htmlFor="explorer-sort" className="sr-only">
            Ordenar por
          </label>
          <select
            id="explorer-sort"
            value={`${sortKey}:${sortDir}`}
            onChange={(e) => {
              const [k, d] = e.target.value.split(':') as [SortKey, 'asc' | 'desc']
              setSortKey(k)
              setSortDir(d)
            }}
            className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).flatMap((k) =>
              (k === 'rank' ? (['asc'] as const) : (['desc', 'asc'] as const)).map((d) => (
                <option key={`${k}:${d}`} value={`${k}:${d}`}>
                  {SORT_LABELS[k]}
                  {k === 'rank' ? '' : d === 'desc' ? ' (maior)' : ' (menor)'}
                </option>
              )),
            )}
          </select>
          <Segmented
            label="Visualização"
            value={view}
            onChange={setView}
            options={[
              { value: 'table', label: <Rows3 className="size-3.5" aria-hidden="true" />, ariaLabel: 'Tabela' },
              { value: 'cards', label: <LayoutGrid className="size-3.5" aria-hidden="true" />, ariaLabel: 'Cards' },
            ]}
          />
        </div>
      </div>

      {showFilters && (
        <div id="explorer-filters" className="animate-in fade-in slide-in-from-top-1 duration-200">
          <FilterPanel filters={filters} onChange={patch} categories={categories} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-live="polite">
        <span>
          <span className="text-foreground tabular">{results.length}</span> de {source.length} produtos
        </span>
        {window && (
          <span>
            · {PERIOD_LABELS[period]} ({formatRange(window.windowStart, window.windowEnd)})
          </span>
        )}
        {(activeCount > 0 || filters.query) && (
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="inline-flex items-center gap-1 text-primary hover:underline focus-visible:underline focus-visible:outline-none"
          >
            <X className="size-3" aria-hidden="true" />
            Limpar filtros
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <p className="text-sm text-foreground">Nenhum produto corresponde aos filtros.</p>
          <p className="text-xs text-muted-foreground">Ajuste os critérios ou limpe os filtros para ver o catálogo.</p>
        </div>
      ) : view === 'table' ? (
        <ProductTable items={results} sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((item) => (
            <ProductCard key={`${item.entry.windowDays}-${item.product.id}`} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
