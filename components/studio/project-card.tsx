'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Copy, ImageOff, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { styleLabel } from '@/lib/studio/options'
import { StorageQuotaError, projectStore } from '@/lib/studio/project-store'
import { scriptProviderLabel } from '@/lib/studio/script-source'
import type { VideoProject } from '@/lib/studio/types'

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

function status(project: VideoProject) {
  if (project.scenes.length) return 'Storyboard pronto'
  if (project.script) return `Roteiro · ${scriptProviderLabel(project.script)}`
  if (project.product) return 'Rascunho'
  return 'Sem produto'
}

export function ProjectCard({ project, manage = false }: { project: VideoProject; manage?: boolean }) {
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(project.name)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cover = project.product?.images.find((i) => i.selected) ?? project.product?.images[0]
  const href = `/estudio/criar?projeto=${encodeURIComponent(project.id)}`

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
      <Link href={href} className="flex gap-3 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="relative flex aspect-[9/16] w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote CDN and data URLs
            <img src={cover.url} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <ImageOff className="size-4 text-muted-foreground" aria-hidden="true" />
          )}
        </span>
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="line-clamp-2 text-sm leading-snug font-medium text-foreground">{project.name}</span>
          <span className="text-xs text-muted-foreground">
            {styleLabel(project.settings.style)} · {project.settings.durationSeconds} s
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{status(project)}</Badge>
            <time dateTime={project.updatedAt} className="text-[11px] text-muted-foreground">
              {dateFmt.format(new Date(project.updatedAt))}
            </time>
          </span>
        </span>
      </Link>

      {manage && (
        <div className="mt-auto flex flex-col gap-2 border-t border-border px-3 py-2">
          {renaming ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                projectStore.rename(project.id, name)
                setRenaming(false)
              }}
            >
              <label className="sr-only" htmlFor={`rename-${project.id}`}>
                Novo nome
              </label>
              <Input id={`rename-${project.id}`} value={name} maxLength={120} autoFocus onChange={(e) => setName(e.target.value)} className="h-8" />
              <Button type="submit" size="sm" disabled={!name.trim()}>
                Salvar
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setRenaming(false)}>
                Cancelar
              </Button>
            </form>
          ) : confirmDelete ? (
            <div className="flex items-center justify-between gap-2" role="alert">
              <span className="text-xs text-foreground">Excluir este projeto?</span>
              <span className="flex gap-1">
                <Button size="sm" variant="destructive" onClick={() => projectStore.remove(project.id)}>
                  Excluir
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Cancelar
                </Button>
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={href} />}>
                Abrir
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Ações para ${project.name}`} />}>
                  <MoreHorizontal aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setName(project.name)
                      setRenaming(true)
                    }}
                  >
                    <Pencil aria-hidden="true" />
                    Renomear
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      try {
                        projectStore.duplicate(project.id)
                        setError(null)
                      } catch (e) {
                        setError(e instanceof StorageQuotaError ? e.message : 'Não foi possível duplicar.')
                      }
                    }}
                  >
                    <Copy aria-hidden="true" />
                    Duplicar
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
                    <Trash2 aria-hidden="true" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </article>
  )
}
