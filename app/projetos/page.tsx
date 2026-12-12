import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import { ProjectsList } from '@/components/studio/projects-list'

export const metadata: Metadata = { title: 'Meus projetos' }

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Meus projetos"
        description="Projetos do Estúdio IA salvos neste navegador. Abra, renomeie, duplique ou exclua."
        actions={
          <Button nativeButton={false} render={<Link href="/estudio/criar" />}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Novo projeto
          </Button>
        }
      />
      <ProjectsList />
    </>
  )
}
