'use client'

import Link from 'next/link'
import { LineChart, Sparkles, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFavorites } from '@/hooks/use-favorites'
import { cn } from '@/lib/utils'

export function FavoriteButton({
  productId,
  productName,
  size = 'icon-sm',
  withLabel = false,
}: {
  productId: string
  productName: string
  size?: 'icon-sm' | 'sm' | 'default' | 'lg'
  withLabel?: boolean
}) {
  const { isFavorite, toggle } = useFavorites()
  const active = isFavorite(productId)
  const label = active ? 'Remover dos favoritos' : 'Adicionar aos favoritos'
  const button = (
    <Button
      variant="outline"
      size={withLabel ? size : 'icon-sm'}
      aria-pressed={active}
      aria-label={withLabel ? undefined : `${label}: ${productName}`}
      onClick={() => toggle(productId)}
      className={cn(active && 'border-primary/40 text-primary')}
    >
      <Star className={cn('transition-transform', active && 'scale-110 fill-current')} aria-hidden="true" />
      {withLabel && <span>{active ? 'Favoritado' : 'Favoritar'}</span>}
    </Button>
  )
  if (withLabel) return button
  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function AnalyzeButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link href={`/produto/${productId}`} />}
    >
      <LineChart aria-hidden="true" />
      <span className={cn(compact && 'sr-only')}>Analisar</span>
    </Button>
  )
}

export function CreateVideoButton({
  productId,
  size = 'sm',
  compact = false,
  className,
}: {
  productId: string
  size?: 'sm' | 'default' | 'lg'
  compact?: boolean
  className?: string
}) {
  return (
    <Button
      size={size}
      className={className}
      nativeButton={false}
      render={<Link href={`/estudio/criar?produto=${encodeURIComponent(productId)}`} />}
    >
      <Sparkles aria-hidden="true" />
      <span className={cn(compact && 'sr-only')}>Criar vídeo com IA</span>
    </Button>
  )
}
