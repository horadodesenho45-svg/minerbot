import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, Info } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SectionCard } from '@/components/section-card'
import { GrowthValue } from '@/components/product/growth-value'
import { CreateVideoButton, FavoriteButton } from '@/components/product/product-actions'
import { ChannelBreakdown } from '@/components/product/channel-breakdown'
import { ProductGallery } from '@/components/product/product-gallery'
import { ListingSummary } from '@/components/product/listing-summary'
import { ListingDetails } from '@/components/product/listing-details'
import { AvailabilityBadge } from '@/components/product/availability-badge'
import { GarimpoScorePanel } from '@/components/score/garimpo-score-panel'
import { catalogService } from '@/lib/data/catalog-service'
import { formatBRL, formatDate, formatInt, formatPct, formatRange } from '@/lib/format'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  const detail = await catalogService.getProductDetail(id)
  return { title: detail?.product.name ?? 'Produto não encontrado' }
}

function translateEnrichmentError(error: string | null): string {
  if (!error) return 'Os dados complementares deste anúncio não foram encontrados.'
  if (/not for sale/i.test(error)) return 'O anúncio não está à venda no momento da coleta.'
  return error
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params
  const [detail, meta] = await Promise.all([catalogService.getProductDetail(id), catalogService.getMeta()])
  if (!detail) notFound()
  const { product, rankings } = detail
  const listing = product.enrichment
  const hasListing = listing !== null && listing.error === null && listing.title !== null
  const title = (hasListing && listing.title) || product.name
  const shopUrl = (hasListing && listing.url) || product.tiktokUrl

  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start" nativeButton={false} render={<Link href="/explorar" />}>
        <ArrowLeft aria-hidden="true" />
        Explorar produtos
      </Button>

      <header className="grid gap-6 rounded-xl border border-border bg-card p-4 md:p-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <ProductGallery images={product.imageUrls} name={product.name} />

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{product.categoryLabel}</Badge>
            {rankings.map(({ entry }) => (
              <Badge key={entry.windowDays} variant="outline" className="font-mono text-muted-foreground tabular">
                #{entry.rank} · {entry.ranking === 'bestsellers' ? 'Mais vendidos' : 'Em alta'} {entry.windowDays}d
              </Badge>
            ))}
            {!hasListing && <AvailabilityBadge availability={product.availability} />}
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-pretty text-lg leading-snug font-semibold tracking-tight text-foreground md:text-xl">
              {title}
            </h1>
            <p className="text-xs text-muted-foreground">
              ID {product.id} · Lançamento {formatDate(product.launchDate)}
              {title !== product.name && <> · Nome no ranking: {product.name}</>}
            </p>
          </div>

          {hasListing ? (
            <ListingSummary enrichment={listing} availability={product.availability} />
          ) : (
            <div className="flex gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                {translateEnrichmentError(listing?.error ?? null)} Preço atual, avaliações e variações não estão
                disponíveis; as métricas TokConnect abaixo continuam válidas.
              </p>
            </div>
          )}

          <div className="mt-auto flex flex-col gap-2 sm:flex-row">
            <CreateVideoButton productId={product.id} size="lg" className="sm:flex-1" />
            <FavoriteButton productId={product.id} productName={product.name} withLabel size="lg" />
            {shopUrl && (
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<a href={shopUrl} target="_blank" rel="noopener noreferrer" />}
              >
                <ExternalLink aria-hidden="true" />
                Ver no TikTok Shop
                <span className="sr-only">(abre em nova aba)</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <h2 className="pt-2 text-sm font-medium text-foreground">Métricas de mercado · {meta.source}</h2>

      {rankings.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
          Este produto não possui métricas de ranking disponíveis.
        </p>
      )}

      {rankings.map(({ entry, earningPerSaleBrl, score }) => {
        const stats = [
          { label: 'Faturamento estimado', value: formatBRL(entry.estimatedRevenueBrl) },
          { label: 'Unidades vendidas', value: formatInt(entry.estimatedUnits) },
          { label: 'Preço médio', value: formatBRL(entry.avgPriceBrl) },
          { label: 'Comissão', value: formatPct(entry.commissionPct) },
          { label: 'Ganho por venda', value: formatBRL(earningPerSaleBrl) },
          { label: 'Criadores', value: formatInt(entry.creators) },
        ]
        return (
          <div key={entry.windowDays} className="flex flex-col gap-4">
          <GarimpoScorePanel score={score} />
          <SectionCard
            title={`${entry.ranking === 'bestsellers' ? 'Mais vendidos' : 'Radar em alta'} · ${entry.windowDays} dias`}
            description={`${formatRange(entry.windowStart, entry.windowEnd)} · posição #${entry.rank} · coletado em ${formatDate(entry.retrievedOn)}`}
            action={<GrowthValue pct={entry.growthPct} tenX={entry.growth10xOrMore} className="text-sm" />}
          >
            <div className="grid gap-4 lg:grid-cols-5">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-3">
                {stats.map((s) => (
                  <div key={s.label} className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
                    <dt className="text-xs text-muted-foreground">{s.label}</dt>
                    <dd className="text-lg font-semibold text-foreground tabular">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="lg:col-span-2">
                <ChannelBreakdown entry={entry} />
              </div>
            </div>
          </SectionCard>
          </div>
        )
      })}

      {hasListing && (
        <>
          <h2 className="pt-2 text-sm font-medium text-foreground">Detalhes do anúncio · {listing.source}</h2>
          <ListingDetails enrichment={listing} description={product.description} />
        </>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Faturamento, unidades, preço médio, comissão e criadores são estimativas {meta.source} para o período indicado.
        “Ganho por venda” = preço médio × comissão, antes de taxas e devoluções. Preço atual, avaliações, estoque,
        variações e descrição vêm de uma consulta ao anúncio ({listing?.source ?? 'Apify'}) e podem mudar a qualquer
        momento; a marca não é verificada.
      </p>
    </div>
  )
}
