import type { Metadata } from 'next'
import { FolderKanban } from 'lucide-react'
import { ComingSoon } from '@/components/coming-soon'

export const metadata: Metadata = { title: 'Meus projetos' }

export default function ProjectsPage() {
  return (
    <ComingSoon
      title="Meus projetos"
      icon={FolderKanban}
      description="Organize roteiros e vídeos criados no Estúdio IA por produto e campanha."
      planned={['Histórico de criações', 'Status por campanha', 'Duplicar e editar roteiros', 'Desempenho pós-publicação']}
    />
  )
}
