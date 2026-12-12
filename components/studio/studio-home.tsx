'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, PackagePlus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProjectCard } from '@/components/studio/project-card'
import { useHydrated } from '@/hooks/use-hydrated'
import { STYLE_OPTIONS } from '@/lib/studio/options'
import { sortByUpdated, useProjects } from '@/lib/studio/project-store'

export function StudioHome() {
  const hydrated = useHydrated()
  const projects = sortByUpdated(useProjects()).slice(0, 3)

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 md:p-7" aria-labelledby="studio-start">
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 id="studio-start" className="text-xl font-semibold text-balance text-foreground">
            Do produto ao roteiro em minutos
          </h2>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            Escolha um item do catálogo ou cadastre o seu, defina estilo e tom, e saia com roteiro e storyboard 9:16
            editáveis. A geração do vídeo será liberada quando o provedor for conectado.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" nativeButton={false} render={<Link href="/estudio/criar" />}>
            <Search data-icon="inline-start" aria-hidden="true" />
            Escolher do catálogo
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/estudio/criar?manual=1" />}>
            <PackagePlus data-icon="inline-start" aria-hidden="true" />
            Cadastrar produto próprio
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="styles-title">
        <h2 id="styles-title" className="text-base font-semibold text-foreground">
          Comece por um estilo
        </h2>
        <ul className="flex snap-x gap-3 overflow-x-auto pb-2">
          {STYLE_OPTIONS.map((style, i) => (
            <li key={style.value} className="studio-rise w-40 shrink-0 snap-start" style={{ animationDelay: `${i * 60}ms` }}>
              <Link
                href={`/estudio/criar?estilo=${style.value}`}
                className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative block aspect-[9/16] overflow-hidden rounded-xl border border-border bg-secondary">
                  <Image
                    src={style.image}
                    alt=""
                    fill
                    sizes="160px"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                </span>
                <span className="flex flex-col gap-0.5 px-0.5">
                  <span className="text-sm font-medium text-foreground">{style.label}</span>
                  <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{style.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="recent-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-title" className="text-base font-semibold text-foreground">
            Projetos recentes
          </h2>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/projetos" />}>
            Ver todos
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
        {!hydrated ? null : projects.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            Nenhum projeto salvo ainda. Eles ficam guardados neste navegador.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id}>
                <ProjectCard project={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
