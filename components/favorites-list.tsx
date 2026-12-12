'use client'

import Link from 'next/link'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/explorer/product-card'
import { useFavorites } from '@/hooks/use-favorites'
import type { RankedProduct } from '@/lib/data/types'

export function FavoritesList({ items }: { items: RankedProduct[] }) {
  const { ids } = useFavorites()
  const seen = new Set<string>()
  const favorites = items.filter((i) => {
    if (!ids.includes(i.product.id) || seen.has(i.product.id)) return false
    seen.add(i.product.id)
    return true
  })

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
          <Star className="size-5" aria-hidden="true" />
        </span>
        <p className="text-sm text-foreground">Nenhum produto favoritado ainda.</p>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          Use a estrela nas listas de produtos para salvar oportunidades e voltar a elas depois.
        </p>
        <Button size="sm" nativeButton={false} render={<Link href="/explorar" />}>
          Explorar produtos
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {favorites.map((item) => (
        <ProductCard key={item.product.id} item={item} showPeriod />
      ))}
    </div>
  )
}
