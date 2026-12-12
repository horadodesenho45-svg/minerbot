import { AlertTriangle, Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Availability, ProductEnrichment } from '@/lib/data/types'
import { formatBRL, formatDate, formatInt, formatRating, NOT_AVAILABLE } from '@/lib/format'
import { AvailabilityBadge } from './availability-badge'

/** Price, rating, seller and stock from the Apify listing snapshot. */
export function ListingSummary({
  enrichment,
  availability,
}: {
  enrichment: ProductEnrichment
  availability: Availability
}) {
  const { price, listPrice, discountPercent, priceRange } = enrichment
  const hasDiscount = listPrice !== null && price !== null && listPrice > price
  const rows = [
    { label: 'Vendedor', value: enrichment.seller ?? NOT_AVAILABLE },
    { label: 'Estoque', value: enrichment.stock === null ? NOT_AVAILABLE : `${formatInt(enrichment.stock)} un.` },
    {
      label: 'Vendidos no anúncio',
      value: formatInt(enrichment.listingSoldCount),
      hint: 'Contador do anúncio, período não informado. Não equivale às vendas de 7 ou 30 dias.',
    },
  ]

  return (
    <section aria-labelledby="listing-price" className="flex flex-col gap-4 rounded-lg border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="listing-price" className="text-xs text-muted-foreground">
            Preço consultado no anúncio · {formatDate(enrichment.scrapedAt)}
          </h2>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-semibold tracking-tight text-foreground tabular">{formatBRL(price)}</span>
            {hasDiscount && (
              <span className="text-sm text-muted-foreground line-through tabular">
                <span className="sr-only">Preço original: </span>
                {formatBRL(listPrice)}
              </span>
            )}
            {hasDiscount && discountPercent !== null && (
              <Badge className="bg-primary/15 text-primary tabular">-{discountPercent}%</Badge>
            )}
          </div>
          {priceRange && priceRange[0] !== priceRange[1] && (
            <p className="text-xs text-muted-foreground tabular">
              Faixa entre variações: {formatBRL(priceRange[0])} – {formatBRL(priceRange[1])}
            </p>
          )}
        </div>
        <AvailabilityBadge availability={availability} showAvailable />
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Star
          className={enrichment.rating === null ? 'size-4 text-muted-foreground' : 'size-4 fill-foreground text-foreground'}
          aria-hidden="true"
        />
        <span className="font-medium text-foreground tabular">{formatRating(enrichment.rating)}</span>
        <span className="text-muted-foreground tabular">
          {enrichment.reviewsCount === null
            ? '· avaliações não disponíveis'
            : `· ${formatInt(enrichment.reviewsCount)} ${enrichment.reviewsCount === 1 ? 'avaliação' : 'avaliações'}`}
        </span>
      </div>

      <dl className="grid gap-3 border-t border-border pt-3 sm:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label} className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{r.label}</dt>
            <dd className="truncate text-sm font-medium text-foreground tabular">{r.value}</dd>
            {r.hint && <dd className="text-xs leading-snug text-muted-foreground">{r.hint}</dd>}
          </div>
        ))}
      </dl>

      <BrandRow enrichment={enrichment} />
    </section>
  )
}

function BrandRow({ enrichment }: { enrichment: ProductEnrichment }) {
  const { brandFromSpecifications: declared, brandListed, brandConflict } = enrichment
  if (!declared && !brandListed) return null
  if (brandConflict) {
    return (
      <div className="flex gap-2 rounded-md border border-primary/30 bg-accent p-3 text-xs leading-relaxed text-foreground">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-medium">Marca não verificada — dados conflitantes.</span> Especificações do anúncio
          informam <strong className="font-medium">{declared ?? NOT_AVAILABLE}</strong>; o campo de marca coletado
          informa <strong className="font-medium">{brandListed ?? NOT_AVAILABLE}</strong>.
        </p>
      </div>
    )
  }
  return (
    <p className="text-xs text-muted-foreground">
      Marca declarada no anúncio: <span className="text-foreground">{declared ?? brandListed}</span> (não verificada)
    </p>
  )
}
