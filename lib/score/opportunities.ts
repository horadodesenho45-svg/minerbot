/**
 * Dynamic Radar sections derived from scored products of a single window.
 * Pure: no runtime imports, so it stays testable under plain Node.
 */
import type { RankedProduct } from '../data/types'
import type { CriterionKey } from './garimpo-score'

export type OpportunityKey = 'best' | 'growth' | 'commission' | 'competition' | 'video' | 'affordable'

export interface OpportunitySection {
  key: OpportunityKey
  title: string
  description: string
  items: RankedProduct[]
}

export interface OpportunityFlags {
  unknownAvailability: boolean
  unknownCommission: boolean
}

export const SECTION_LIMIT = 6

export function flagsFor(item: RankedProduct): OpportunityFlags {
  return {
    unknownAvailability: item.product.availability === 'unknown',
    unknownCommission: item.entry.commissionPct === null,
  }
}

function criterionScore(item: RankedProduct, key: CriterionKey): number | null {
  return item.score.criteria.find((c) => c.key === key)?.score ?? null
}

function indicator(item: RankedProduct, key: string): number | null {
  for (const c of item.score.criteria) {
    const found = c.indicators.find((i) => i.key === key)
    if (found) return found.value
  }
  return null
}

function median(values: number[]): number | null {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Desc sort on a primary value, tie-broken by Garimpo Score then rank. */
function rankBy(items: RankedProduct[], value: (i: RankedProduct) => number | null): RankedProduct[] {
  return items
    .filter((i) => value(i) !== null)
    .sort(
      (a, b) =>
        value(b)! - value(a)! ||
        (b.score.score ?? b.score.partialScore ?? -1) - (a.score.score ?? a.score.partialScore ?? -1) ||
        a.entry.rank - b.entry.rank,
    )
}

export function buildOpportunitySections(items: RankedProduct[], limit = SECTION_LIMIT): OpportunitySection[] {
  const eligible = items.filter((i) => i.product.availability !== 'unavailable')
  const unitsMedian = median(eligible.map((i) => i.entry.estimatedUnits).filter((v): v is number => v !== null))
  const priceMedian = median(eligible.map((i) => i.entry.avgPriceBrl).filter((v): v is number => v !== null && v > 0))

  const sections: OpportunitySection[] = [
    {
      key: 'best',
      title: 'Melhores oportunidades para afiliados',
      description: 'Maiores Garimpo Scores com cobertura de dados suficiente.',
      items: rankBy(eligible, (i) => (i.score.status === 'scored' ? i.score.score : null)),
    },
    {
      key: 'growth',
      title: 'Crescimento acelerado',
      description: 'Maior crescimento de faturamento em relação ao período anterior.',
      items: rankBy(eligible, (i) => {
        const g = indicator(i, 'growthPct')
        return g !== null && g > 0 ? g : null
      }),
    },
    {
      key: 'commission',
      title: 'Alta comissão',
      description: 'Maior comissão percentual; empate decidido pelo ganho por venda.',
      items: rankBy(eligible, (i) => {
        const pct = i.entry.commissionPct
        return pct === null || pct <= 0 ? null : pct + (i.earningPerSaleBrl ?? 0) / 1e6
      }),
    },
    {
      key: 'competition',
      title: 'Baixa concorrência relativa',
      description:
        unitsMedian !== null
          ? 'Mais unidades por criador entre produtos com vendas acima da mediana do período.'
          : 'Mais unidades vendidas por criador.',
      items: rankBy(eligible, (i) => {
        const units = i.entry.estimatedUnits
        if (units === null || (unitsMedian !== null && units < unitsMedian)) return null
        return indicator(i, 'unitsPerCreator')
      }),
    },
    {
      key: 'video',
      title: 'Bom desempenho em vídeos',
      description: 'Faturamento e participação dos vídeos acima dos demais produtos.',
      items: rankBy(eligible, (i) => {
        const rev = indicator(i, 'videoRevenue')
        return rev !== null && rev > 0 ? criterionScore(i, 'video') : null
      }),
    },
    {
      key: 'affordable',
      title: 'Boa demanda e preço acessível',
      description:
        priceMedian !== null
          ? 'Mais unidades vendidas entre produtos com preço médio até a mediana do período.'
          : 'Mais unidades vendidas.',
      items: rankBy(eligible, (i) => {
        const price = i.entry.avgPriceBrl
        if (price === null || price <= 0 || (priceMedian !== null && price > priceMedian)) return null
        return i.entry.estimatedUnits
      }),
    },
  ]

  return sections.map((s) => ({ ...s, items: s.items.slice(0, limit) }))
}
