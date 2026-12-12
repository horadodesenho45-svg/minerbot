'use client'

import Link from 'next/link'
import { useDeferredValue, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ProjectCard } from '@/components/studio/project-card'
import { useHydrated } from '@/hooks/use-hydrated'
import { sortByUpdated, useProjects } from '@/lib/studio/project-store'

export function ProjectsList() {
  const hydrated = useHydrated()
  const projects = sortByUpdated(useProjects())
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query).trim().toLowerCase()
  const filtered = q
    ? projects.filter((p) => `${p.name} ${p.product?.name ?? ''}`.toLowerCase().includes(q))
    : projects

  if (!hydrated) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-6">
        <h2 className="text-base font-semibold text-foreground">Nenhum projeto ainda</h2>
        <p className="text-sm text-muted-foreground">Crie o primeiro no Estúdio IA. Projetos ficam salvos neste navegador.</p>
        <Button nativeButton={false} render={<Link href="/estudio/criar" />}>
          <Plus data-icon="inline-start" aria-hidden="true" />
          Novo projeto
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block max-w-sm">
        <span className="sr-only">Pesquisar projetos</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar projetos" className="h-10 pl-9" />
      </label>
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum projeto corresponde à busca.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} manage />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
