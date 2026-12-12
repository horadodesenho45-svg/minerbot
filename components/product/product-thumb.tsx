import { Package } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ProductThumb({
  imageUrl,
  name,
  className,
}: {
  imageUrl: string | null
  name: string
  className?: string
}) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        className={cn('size-10 shrink-0 rounded-md border border-border object-cover', className)}
      />
    )
  }
  return (
    <div
      role="img"
      aria-label="Imagem não disponível"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-muted-foreground',
        className,
      )}
    >
      <Package className="size-[45%]" aria-hidden="true" />
    </div>
  )
}
