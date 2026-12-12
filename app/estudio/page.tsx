import type { Metadata } from 'next'
import { Sparkles } from 'lucide-react'
import { ComingSoon } from '@/components/coming-soon'
import { ProductThumb } from '@/components/product/product-thumb'
import { catalogService } from '@/lib/data/catalog-service'

export const metadata: Metadata = { title: 'Estúdio IA' }

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ produto?: string | string[] }>
}) {
  const { produto } = await searchParams
  const id = Array.isArray(produto) ? produto[0] : produto
  const detail = id ? await catalogService.getProductDetail(id) : null

  return (
    <ComingSoon
      title="Estúdio IA"
      icon={Sparkles}
      description="Crie roteiros, ganchos e vídeos para produtos do TikTok Shop a partir das métricas do catálogo."
      planned={[
        'Roteiros e ganchos gerados por IA',
        'Variações de vídeo por produto',
        'Legendas e hashtags otimizadas',
        'Exportação para o TikTok',
      ]}
    >
      {detail && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <ProductThumb imageUrl={detail.product.imageUrl} name={detail.product.name} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Produto selecionado</span>
            <span className="truncate text-sm text-foreground">{detail.product.name}</span>
          </div>
        </div>
      )}
    </ComingSoon>
  )
}
