'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ImageOff, Package } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Remote product image with lazy loading, a skeleton while loading and an
 * icon fallback when the URL is missing or the CDN fails. Parent sizing is
 * controlled through `className`.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  eager = false,
  fit = 'cover',
  className,
}: {
  src: string | null
  alt: string
  sizes: string
  eager?: boolean
  fit?: 'cover' | 'contain'
  className?: string
}) {
  return (
    <div className={cn('relative overflow-hidden bg-secondary', className)}>
      {/* Keyed so a new URL resets the loading/error state. */}
      <ImageInner key={src ?? 'none'} src={src} alt={alt} sizes={sizes} eager={eager} fit={fit} />
    </div>
  )
}

function ImageInner({
  src,
  alt,
  sizes,
  eager,
  fit,
}: {
  src: string | null
  alt: string
  sizes: string
  eager: boolean
  fit: 'cover' | 'contain'
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error')

  if (!src || status === 'error') {
    const Icon = src ? ImageOff : Package
    return (
      <div
        role="img"
        aria-label={src ? `Imagem indisponível: ${alt}` : 'Imagem não disponível'}
        className="absolute inset-0 flex items-center justify-center text-muted-foreground"
      >
        <Icon className="size-[40%] max-h-10 max-w-10" aria-hidden="true" />
      </div>
    )
  }

  return (
    <>
      {status === 'loading' && <div className="absolute inset-0 animate-pulse bg-muted" aria-hidden="true" />}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn(
          'transition-opacity duration-300',
          fit === 'cover' ? 'object-cover' : 'object-contain',
          status === 'loaded' ? 'opacity-100' : 'opacity-0',
        )}
      />
    </>
  )
}
