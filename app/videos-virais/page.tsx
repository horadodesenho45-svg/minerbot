import type { Metadata } from 'next'
import { Clapperboard } from 'lucide-react'
import { ComingSoon } from '@/components/coming-soon'

export const metadata: Metadata = { title: 'Vídeos virais' }

export default function ViralVideosPage() {
  return (
    <ComingSoon
      title="Vídeos virais"
      icon={Clapperboard}
      description="Descubra os vídeos de afiliados que mais venderam cada produto do catálogo."
      planned={[
        'Vídeos com maior faturamento por produto',
        'Ganchos e formatos que mais convertem',
        'Filtro por categoria e período',
        'Atalho para recriar o formato no Estúdio IA',
      ]}
    />
  )
}
