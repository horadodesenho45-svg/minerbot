import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { StudioHome } from '@/components/studio/studio-home'

export const metadata: Metadata = {
  title: 'Estúdio IA',
  description: 'Monte roteiros e storyboards de vídeos 9:16 para produtos do TikTok Shop.',
}

export default function StudioPage() {
  return (
    <>
      <PageHeader title="Estúdio IA" description="Crie projetos de vídeo para produtos do catálogo ou para os seus." />
      <StudioHome />
    </>
  )
}
