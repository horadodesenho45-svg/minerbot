import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'

export function ProductThumb({
  imageUrl,
  name,
  className,
  sizes = '48px',
}: {
  imageUrl: string | null
  name: string
  className?: string
  sizes?: string
}) {
  return (
    <ProductImage
      src={imageUrl}
      alt={name}
      sizes={sizes}
      className={cn('size-10 shrink-0 rounded-md border border-border', className)}
    />
  )
}
