export const NOT_AVAILABLE = 'Não disponível'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlCompact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 2,
})
const intFmt = new Intl.NumberFormat('pt-BR')
const intCompact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const pctFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

export function formatBRL(v: number | null | undefined, compact = false): string {
  if (v === null || v === undefined) return NOT_AVAILABLE
  return compact ? brlCompact.format(v) : brl.format(v)
}

export function formatInt(v: number | null | undefined, compact = false): string {
  if (v === null || v === undefined) return NOT_AVAILABLE
  return compact ? intCompact.format(v) : intFmt.format(v)
}

export function formatPct(v: number | null | undefined): string {
  if (v === null || v === undefined) return NOT_AVAILABLE
  return `${pctFmt.format(v)}%`
}

export function formatGrowth(pct: number | null, tenX: boolean | null): string {
  if (tenX === true) return '10x ou mais'
  if (pct === null) return NOT_AVAILABLE
  return `${pct > 0 ? '+' : ''}${pctFmt.format(pct)}%`
}

export function growthTone(pct: number | null, tenX: boolean | null): 'up' | 'down' | 'flat' | 'na' {
  if (tenX === true) return 'up'
  if (pct === null) return 'na'
  if (pct > 0) return 'up'
  if (pct < 0) return 'down'
  return 'flat'
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return NOT_AVAILABLE
  const [y, m, d] = iso.slice(0, 10).split('-')
  return y && m && d ? `${d}/${m}/${y}` : iso
}

const ratingFmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function formatRating(v: number | null | undefined): string {
  if (v === null || v === undefined) return NOT_AVAILABLE
  return ratingFmt.format(v)
}

export function formatRange(start: string, end: string): string {
  return `${formatDate(start)} – ${formatDate(end)}`
}
