'use client'

import { INSUFFICIENT_LABEL, TIERS } from '@/lib/score/garimpo-score'
import type { Filters } from './explorer-logic'

const FIELD =
  'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30'

function NumberField({
  id,
  label,
  value,
  onChange,
  placeholder,
  suffix,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  suffix?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${FIELD} tabular ${suffix ? 'pr-12' : ''}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}

export function FilterPanel({
  filters,
  onChange,
  categories,
}: {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  categories: { value: string; label: string }[]
}) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-3 xl:grid-cols-9">
      <div className="col-span-2 flex flex-col gap-1.5 md:col-span-3 xl:col-span-2">
        <label htmlFor="f-category" className="text-xs text-muted-foreground">
          Categoria
        </label>
        <select
          id="f-category"
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className={FIELD}
        >
          <option value="all">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <NumberField id="f-min-price" label="Preço mín." suffix="R$" value={filters.minPrice} onChange={(v) => onChange({ minPrice: v })} />
      <NumberField id="f-max-price" label="Preço máx." suffix="R$" value={filters.maxPrice} onChange={(v) => onChange({ maxPrice: v })} />
      <NumberField id="f-min-revenue" label="Faturamento mín." suffix="R$" value={filters.minRevenue} onChange={(v) => onChange({ minRevenue: v })} />
      <NumberField id="f-min-units" label="Vendas mín." suffix="un." value={filters.minUnits} onChange={(v) => onChange({ minUnits: v })} />
      <NumberField id="f-min-commission" label="Comissão mín." suffix="%" value={filters.minCommission} onChange={(v) => onChange({ minCommission: v })} />
      <NumberField id="f-min-growth" label="Crescimento mín." suffix="%" value={filters.minGrowth} onChange={(v) => onChange({ minGrowth: v })} />
      <NumberField id="f-min-creators" label="Criadores mín." value={filters.minCreators} onChange={(v) => onChange({ minCreators: v })} />
      <div className="col-span-2 flex flex-col gap-1.5 md:col-span-2 xl:col-span-2">
        <label htmlFor="f-tier" className="text-xs text-muted-foreground">
          Classificação Garimpo
        </label>
        <select id="f-tier" value={filters.tier} onChange={(e) => onChange({ tier: e.target.value })} className={FIELD}>
          <option value="all">Todas as classificações</option>
          {TIERS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label} ({t.min}+)
            </option>
          ))}
          <option value="insufficient">{INSUFFICIENT_LABEL}</option>
        </select>
      </div>
      <NumberField id="f-min-score" label="Score mín." suffix="/100" value={filters.minScore} onChange={(v) => onChange({ minScore: v })} />
    </div>
  )
}
