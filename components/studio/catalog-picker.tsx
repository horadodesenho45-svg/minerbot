'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ProductImage } from '@/components/product/product-image'
import { formatBRL, formatPct } from '@/lib/format'
import type { StudioCatalogItem } from '@/lib/studio/catalog-bridge'

const MAX_RESULTS = 40

function normalize(v: string) {
  return v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function CatalogPicker({
  catalog,
  onSelect,
  selectedId,
}: {
  catalog: StudioCatalogItem[]
  onSelect: (item: StudioCatalogItem) => void
  selectedId?: string | null
}) {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)

  const results = useMemo(() => {
    const q = normalize(deferred.trim())
    const list = q
      ? catalog.filter((i) => normalize(`${i.name} ${i.categoryLabel}`).includes(q))
      : catalog
    return { total: list.length, items: list.slice(0, MAX_RESULTS) }
  }, [catalog, deferred])

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Pesquisar produto no catálogo</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar por nome ou categoria"
          className="h-10 pl-9"
        />
      </label>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {results.total === 0
          ? 'Nenhum produto encontrado.'
          : `${results.total} produto${results.total === 1 ? '' : 's'}${results.total > MAX_RESULTS ? ` · mostrando ${MAX_RESULTS}` : ''}`}
      </p>
      <ul className="flex min-h-0 flex-col gap-1.5 overflow-y-auto pr-1">
        {results.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              aria-current={item.id === selectedId || undefined}
              className="flex w-full items-center gap-3 rounded-xl border border-transparent p-2 text-left transition-colors outline-none hover:border-border hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring aria-[current]:border-primary/50 aria-[current]:bg-primary/10"
            >
              <ProductImage
                src={item.imageUrl}
                alt=""
                sizes="56px"
                className="size-14 shrink-0 rounded-lg"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="line-clamp-2 text-sm leading-snug text-foreground">{item.name}</span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span>{item.categoryLabel}</span>
                  <span className="tabular">{formatBRL(item.price)}</span>
                  {item.commissionPct !== null && (
                    <span className="tabular">Comissão {formatPct(item.commissionPct)}</span>
                  )}
                </span>
              </span>
              {item.scoreValue !== null && (
                <span className="flex shrink-0 flex-col items-end">
                  <span className="tabular text-base font-semibold text-highlight">{item.scoreValue}</span>
                  <span className="text-[11px] text-muted-foreground">Score</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
