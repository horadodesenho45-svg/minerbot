import Link from 'next/link'
import { ArrowRight, Boxes, Layers, TrendingUp, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import { SectionCard } from '@/components/section-card'
import { DataSourceNote } from '@/components/data-source-note'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { CategoryRevenueChart } from '@/components/dashboard/category-revenue-chart'
import { RankedList } from '@/components/dashboard/ranked-list'
import { RisingHighlights } from '@/components/dashboard/rising-highlights'
import { StudioShortcut } from '@/components/dashboard/studio-shortcut'
import { catalogService } from '@/lib/data/catalog-service'
import { formatBRL, formatDate, formatInt, formatRange } from '@/lib/format'

export default async function OverviewPage() {
  const [meta, summary, totals, bestsellers, rising] = await Promise.all([
    catalogService.getMeta(),
    catalogService.getDashboardSummary(),
    catalogService.getCategoryTotals(),
    catalogService.getRankedProducts(30),
    catalogService.getRankedProducts(7),
  ])

  const w30 = summary.window30
  const w7 = summary.window7

  return (
    <>
      <PageHeader
        title="Visão geral"
        description={
          <>
            Panorama do catálogo monitorado no TikTok Shop Brasil. Estimativas {meta.source} com dados até{' '}
            {formatDate(meta.dataEnd)}.
          </>
        }
        actions={
          <Button nativeButton={false} render={<Link href="/explorar" />}>
            Explorar produtos
            <ArrowRight aria-hidden="true" />
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            icon={Boxes}
            label="Produtos monitorados"
            value={formatInt(summary.totalProducts)}
            hint={`${formatInt(summary.totalRankingRecords)} registros de ranking no catálogo`}
          />
          <KpiCard
            icon={Wallet}
            label={`Faturamento top ${summary.bestsellersCount}`}
            value={formatBRL(summary.top50Revenue30d, true)}
            hint={w30 ? `Mais vendidos · ${w30.days} dias (${formatRange(w30.start, w30.end)})` : 'Não disponível'}
            delay={60}
          />
          <KpiCard
            icon={TrendingUp}
            label="Produtos em crescimento"
            value={formatInt(summary.growingCount7d)}
            hint={
              <>
                de {summary.risingCount7d} no radar de {w7?.days ?? 7} dias ·{' '}
                {summary.growingCount30d} entre os mais vendidos de {w30?.days ?? 30} dias
              </>
            }
            delay={120}
          />
          <KpiCard
            icon={Layers}
            label="Categorias disponíveis"
            value={formatInt(summary.categoriesCount)}
            hint="Categorias com produtos no catálogo"
            delay={180}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          <SectionCard
            className="xl:col-span-3"
            title="Faturamento por categoria"
            description={`Total do mercado por canal · ${meta.categoryWindow.days} dias (${formatRange(meta.categoryWindow.start, meta.categoryWindow.end)})`}
          >
            <CategoryRevenueChart totals={totals} />
          </SectionCard>

          <SectionCard
            className="xl:col-span-2"
            title="Top 10 mais vendidos"
            description={w30 ? `Ranking de ${w30.days} dias por faturamento estimado` : undefined}
            action={
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/mais-vendidos" />}>
                Ver todos
              </Button>
            }
            bodyClassName="p-2"
          >
            <RankedList items={bestsellers.slice(0, 10)} />
          </SectionCard>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          <SectionCard
            className="xl:col-span-3"
            title="Destaques em crescimento"
            description={
              w7
                ? `Radar de oportunidades · ${w7.days} dias (${formatRange(w7.start, w7.end)})${
                    meta.risingPriorWindow
                      ? ` vs. ${formatRange(meta.risingPriorWindow.start, meta.risingPriorWindow.end)}`
                      : ''
                  }`
                : undefined
            }
            action={
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/radar" />}>
                Abrir radar
              </Button>
            }
          >
            <RisingHighlights items={rising.slice(0, 6)} />
          </SectionCard>
          <div className="flex flex-col gap-4">
            <StudioShortcut />
          </div>
        </div>

        <DataSourceNote
          meta={meta}
          windows={[
            { label: 'Mais vendidos', window: w30 },
            { label: 'Radar de oportunidades', window: w7 },
            { label: 'Totais por categoria', window: meta.categoryWindow },
          ]}
        />
      </div>
    </>
  )
}
