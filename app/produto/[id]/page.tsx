import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SectionCard } from '@/components/section-card'
import { ProductThumb } from '@/components/product/product-thumb'
import { GrowthValue } from '@/components/product/growth-value'
import { CreateVideoButton, FavoriteButton } from '@/components/product/product-actions'
import { ChannelBreakdown } from '@/components/product/channel-breakdown'
import { catalogService } from '@/lib/data/catalog-service'
import { formatBRL, formatDate, formatInt, formatPct, formatRange } from '@/lib/format'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  const detail = await catalogService.getProductDetail(id)
  return { title: detail?.product.name ?? 'Produto não encontrado' }
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params
  const [detail, meta] = await Promise.all([catalogService.getProductDetail(id), catalogService.getMeta()])
  if (!detail) notFound()
  const { product, rankings } = detail

  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start" nativeButton={false} render={<Link href="/explorar" />}>
        <ArrowLeft aria-hidden="true" />
        Explorar produtos
      </Button>

      <header className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 md:flex-row md:items-start">
        <ProductThumb imageUrl={product.imageUrl} name={product.name} className="size-20 md:size-24" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{product.categoryLabel}</Badge>
            {rankings.map(({ entry }) => (
              <Badge key={entry.windowDays} variant="outline" className="font-mono text-muted-foreground tabular">
                #{entry.rank} · {entry.ranking === 'bestsellers' ? 'Mais vendidos' : 'Em alta'} {entry.windowDays}d
              </Badge>
            ))}
          </div>
          <h1 className="text-pretty text-xl font-semibold tracking-tight text-foreground md:text-2xl">
            {product.name}
          </h1>
          <p className="text-xs text-muted-foreground">
            ID {product.id} · Lançamento {formatDate(product.launchDate)}
          </p>
          {product.description && (
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
          <CreateVideoButton productId={product.id} size="default" />
          <FavoriteButton productId={product.id} productName={product.name} withLabel size="default" />
          {product.tiktokUrl && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={product.tiktokUrl} target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLink aria-hidden="true" />
              Ver no TikTok Shop
            </Button>
          )}
        </div>
      </header>

      {rankings.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
          Este produto não possui métricas de ranking disponíveis.
        </p>
      )}

      {rankings.map(({ entry, earningPerSaleBrl }) => {
        const stats = [
          { label: 'Faturamento estimado', value: formatBRL(entry.estimatedRevenueBrl) },
          { label: 'Unidades vendidas', value: formatInt(entry.estimatedUnits) },
          { label: 'Preço médio', value: formatBRL(entry.avgPriceBrl) },
          { label: 'Comissão', value: formatPct(entry.commissionPct) },
          { label: 'Ganho por venda', value: formatBRL(earningPerSaleBrl) },
          { label: 'Criadores', value: formatInt(entry.creators) },
        ]
        return (
          <SectionCard
            key={entry.windowDays}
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
        )
      })}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Métricas estimadas ({meta.source}). “Ganho por venda” = preço médio × comissão, valor aproximado antes de
        taxas e devoluções.
      </p>
    </div>
  )
}
