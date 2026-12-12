'use client'

import { ChevronLeft, ChevronRight, ImageOff, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { environmentLabel, presenterLabel, styleLabel } from '@/lib/studio/options'
import { totalDuration } from '@/lib/studio/script-generator'
import type { VideoProject } from '@/lib/studio/types'
import { cn } from '@/lib/utils'

export function PhonePreview({
  project,
  activeIndex,
  onSelect,
  onEditSettings,
}: {
  project: VideoProject
  activeIndex: number
  onSelect: (index: number) => void
  onEditSettings?: () => void
}) {
  const { product, scenes, settings } = project
  const scene = scenes[activeIndex] ?? null
  const images = product?.images ?? []
  const fallback = images.find((i) => i.selected) ?? images[0] ?? null
  const image = (scene && images.find((i) => scene.referenceImageIds.includes(i.id))) ?? fallback
  const total = totalDuration(scenes)
  const caption = scene ? scene.narration : project.script?.hook ?? ''

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative aspect-[9/16] w-full max-w-[17rem] overflow-hidden rounded-[2rem] border-[6px] border-secondary bg-background shadow-2xl shadow-primary/10">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote CDN and data URLs
          <img
            key={`${scene?.id ?? 'cover'}-${image.id}`}
            src={image.url}
            alt={product ? `Referência de ${product.name}` : ''}
            className="studio-drift absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-secondary p-6 text-center text-xs text-muted-foreground">
            <ImageOff className="size-6" aria-hidden="true" />
            Escolha um produto e imagens de referência
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-background/70 px-3 py-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase backdrop-blur">
          <span>Prévia da composição</span>
          {scene && (
            <span className="tabular text-foreground">
              {activeIndex + 1}/{scenes.length} · {scene.durationSeconds}s
            </span>
          )}
        </div>
        {settings.autoSubtitles && caption.trim() && (
          <p className="absolute inset-x-3 bottom-8 rounded-lg bg-background/80 px-2.5 py-1.5 text-center text-xs leading-snug font-medium text-pretty text-foreground backdrop-blur">
            {caption}
          </p>
        )}
        {scenes.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 flex gap-1" role="group" aria-label="Linha do tempo das cenas">
            {scenes.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(i)}
                aria-label={`Ver cena ${i + 1}`}
                aria-current={i === activeIndex || undefined}
                style={{ flexGrow: s.durationSeconds }}
                className={cn(
                  'h-1.5 basis-0 rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  i === activeIndex ? 'bg-primary' : i < activeIndex ? 'bg-highlight/70' : 'bg-foreground/30',
                )}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex w-full max-w-[17rem] items-center justify-between gap-2">
        <Button variant="ghost" size="icon-sm" aria-label="Cena anterior" disabled={!scene || activeIndex === 0} onClick={() => onSelect(activeIndex - 1)}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <p className="tabular text-center text-xs text-muted-foreground">
          {scenes.length ? `${total} s de ${settings.durationSeconds} s` : 'Sem cenas ainda'}
        </p>
        <Button variant="ghost" size="icon-sm" aria-label="Próxima cena" disabled={!scene || activeIndex >= scenes.length - 1} onClick={() => onSelect(activeIndex + 1)}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>

      <div className="flex w-full max-w-[17rem] flex-col gap-2 rounded-xl border border-border p-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="text-foreground">{styleLabel(settings.style)}</span> · {settings.durationSeconds} s ·{' '}
          {presenterLabel(settings.presenter)} · {environmentLabel(settings)}
        </p>
        {onEditSettings && (
          <Button variant="ghost" size="sm" className="self-start" onClick={onEditSettings}>
            <Settings2 data-icon="inline-start" aria-hidden="true" />
            Editar configurações
          </Button>
        )}
      </div>
      <p className="max-w-[17rem] text-center text-[11px] leading-relaxed text-muted-foreground">
        Composição das cenas com as imagens de referência. Não é um vídeo gerado.
      </p>
    </div>
  )
}
