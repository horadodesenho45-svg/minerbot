'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { CategoryTotal } from '@/lib/data/types'
import { formatBRL } from '@/lib/format'

const config = {
  video: { label: 'Vídeos', color: 'var(--chart-1)' },
  live: { label: 'Lives', color: 'var(--chart-2)' },
  showcase: { label: 'Vitrine', color: 'var(--chart-3)' },
} satisfies ChartConfig

export function CategoryRevenueChart({ totals }: { totals: CategoryTotal[] }) {
  const data = [...totals]
    .sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0))
    .map((c) => ({
      category: c.categoryLabel,
      video: c.videoRevenue,
      live: c.liveRevenue,
      showcase: c.showcaseRevenue,
    }))

  return (
    <ChartContainer config={config} className="aspect-auto h-[340px] w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 12 }} barCategoryGap={8}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => formatBRL(v, true)}
          fontSize={11}
        />
        <YAxis
          type="category"
          dataKey="category"
          tickLine={false}
          axisLine={false}
          width={150}
          fontSize={12}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    {config[name as keyof typeof config]?.label ?? name}
                  </span>
                  <span className="font-mono font-medium text-foreground tabular">
                    {formatBRL(typeof value === 'number' ? value : null, true)}
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="video" stackId="a" fill="var(--color-video)" radius={[4, 0, 0, 4]} />
        <Bar dataKey="live" stackId="a" fill="var(--color-live)" />
        <Bar dataKey="showcase" stackId="a" fill="var(--color-showcase)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ChartContainer>
  )
}
