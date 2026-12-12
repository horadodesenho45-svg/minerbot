import { Badge } from '@/components/ui/badge'
import type { Availability } from '@/lib/data/types'
import { cn } from '@/lib/utils'

/** Renders nothing for available products unless `showAvailable` is set. */
export function AvailabilityBadge({
  availability,
  showAvailable = false,
  className,
}: {
  availability: Availability
  showAvailable?: boolean
  className?: string
}) {
  if (availability === 'available' && !showAvailable) return null
  const config = {
    available: { label: 'Disponível', className: 'border-positive/30 bg-positive/10 text-positive' },
    unavailable: { label: 'Indisponível', className: 'border-destructive/30 bg-destructive/10 text-destructive' },
    unknown: { label: 'Disponibilidade desconhecida', className: 'text-muted-foreground' },
  }[availability]
  return (
    <Badge variant="outline" className={cn('shrink-0', config.className, className)}>
      {config.label}
    </Badge>
  )
}
