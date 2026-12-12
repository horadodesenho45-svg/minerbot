import { SectionCard } from '@/components/section-card'
import type { ProductEnrichment } from '@/lib/data/types'
import { formatBRL, formatDate, formatInt } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ExpandableText } from './expandable-text'

export function ListingDetails({
  enrichment,
  description,
}: {
  enrichment: ProductEnrichment
  description: string | null
}) {
  const source = `Fonte: ${enrichment.source} · coletado em ${formatDate(enrichment.scrapedAt)}`
  const availableVariants = enrichment.variants.filter((v) => v.available === true).length

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <SectionCard title="Descrição do produto" description={source} className="lg:col-span-3">
        {description ? (
          <ExpandableText text={description} />
        ) : (
          <p className="text-sm text-muted-foreground">Descrição não disponível.</p>
        )}
      </SectionCard>

      <div className="flex flex-col gap-4 lg:col-span-2">
        <SectionCard title="Especificações técnicas" description="Conforme declarado pelo vendedor no anúncio">
          {enrichment.specifications.length > 0 ? (
            <dl className="flex flex-col divide-y divide-border text-sm">
              {enrichment.specifications.map((s) => (
                <div key={s.label} className="flex justify-between gap-4 py-2 first:pt-0 last:pb-0">
                  <dt className="text-muted-foreground">{s.label}</dt>
                  <dd className="text-right text-foreground">{s.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Especificações não disponíveis.</p>
          )}
          {enrichment.categoryPath.length > 0 && (
            <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
              Categoria no TikTok Shop: {enrichment.categoryPath.join(' › ')}
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Variações"
          description={
            enrichment.variants.length > 0
              ? `${formatInt(enrichment.variants.length)} opções · ${formatInt(availableVariants)} disponíveis`
              : 'Cores, modelos e tamanhos'
          }
        >
          {enrichment.variants.length > 0 ? (
            <ul className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto pr-1 text-sm">
              {enrichment.variants.map((v) => (
                <li key={v.skuId} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span
                    className={cn('size-1.5 shrink-0 rounded-full', v.available ? 'bg-positive' : 'bg-muted-foreground/50')}
                    aria-hidden="true"
                  />
                  <span className={cn('min-w-0 flex-1 truncate', v.available ? 'text-foreground' : 'text-muted-foreground')}>
                    {v.options}
                  </span>
                  <span className="text-xs text-muted-foreground tabular">
                    {v.available === true ? 'Disponível' : v.available === false ? 'Indisponível' : 'Não informado'}
                  </span>
                  <span className="w-24 text-right text-foreground tabular">{formatBRL(v.price)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma variação informada.</p>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
