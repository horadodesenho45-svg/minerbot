import type { ScoreTier } from '@/lib/score/garimpo-score'

export const TIER_BADGE: Record<ScoreTier | 'insufficient', string> = {
  excellent: 'bg-primary text-primary-foreground border-transparent',
  high: 'bg-primary/15 text-primary border-primary/30',
  good: 'bg-positive/10 text-positive border-positive/25',
  moderate: 'bg-secondary text-foreground border-border',
  low: 'bg-secondary text-muted-foreground border-border',
  insufficient: 'bg-transparent text-muted-foreground border-dashed border-border',
}

export const TIER_STROKE: Record<ScoreTier, string> = {
  excellent: 'stroke-primary',
  high: 'stroke-primary',
  good: 'stroke-positive',
  moderate: 'stroke-muted-foreground',
  low: 'stroke-muted-foreground',
}

export const TIER_BAR: Record<ScoreTier, string> = {
  excellent: 'bg-primary',
  high: 'bg-primary',
  good: 'bg-positive',
  moderate: 'bg-muted-foreground',
  low: 'bg-muted-foreground',
}
