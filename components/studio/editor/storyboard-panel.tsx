'use client'

import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Empty } from '@/components/studio/editor/script-panel'
import { newSceneId, totalDuration } from '@/lib/studio/script-generator'
import type { ReferenceImage, VideoScene } from '@/lib/studio/types'
import { cn } from '@/lib/utils'

const MAX_SCENES = 12

export function StoryboardPanel({
  scenes,
  images,
  targetSeconds,
  hasScript,
  activeIndex,
  onChange,
  onSelect,
  onGoToScript,
}: {
  scenes: VideoScene[]
  images: ReferenceImage[]
  targetSeconds: number
  hasScript: boolean
  activeIndex: number
  onChange: (scenes: VideoScene[]) => void
  onSelect: (index: number) => void
  onGoToScript: () => void
}) {
  const total = totalDuration(scenes)
  const selectedImages = images.filter((i) => i.selected)

  if (scenes.length === 0) {
    return (
      <Empty
        title="Storyboard vazio"
        text={
          hasScript
            ? 'Monte as cenas a partir do roteiro ou comece do zero.'
            : 'Gere um roteiro primeiro: as cenas são distribuídas a partir dele.'
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onGoToScript}>
              Ir para roteiro
            </Button>
            <Button variant="ghost" onClick={() => onChange([blankScene(selectedImages)])}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              Cena em branco
            </Button>
          </div>
        }
      />
    )
  }

  const update = (index: number, patch: Partial<VideoScene>) =>
    onChange(scenes.map((s, i) => (i === index ? { ...s, ...patch } : s)))

  function move(index: number, delta: number) {
    const next = [...scenes]
    const [item] = next.splice(index, 1)
    next.splice(index + delta, 0, item)
    onChange(next)
    onSelect(index + delta)
  }

  return (
    <div className="flex flex-col gap-4">
      <p
        className={cn(
          'tabular rounded-lg border px-3 py-2 text-sm',
          total === targetSeconds
            ? 'border-border text-muted-foreground'
            : 'border-chart-4/40 bg-chart-4/10 text-foreground',
        )}
        aria-live="polite"
      >
        {scenes.length} cena{scenes.length === 1 ? '' : 's'} · {total} s de {targetSeconds} s
        {total !== targetSeconds && ` · ajuste ${total > targetSeconds ? 'reduzindo' : 'aumentando'} ${Math.abs(total - targetSeconds)} s`}
      </p>

      <ol className="flex flex-col gap-3">
        {scenes.map((scene, index) => (
          <li
            key={scene.id}
            onFocusCapture={() => onSelect(index)}
            onClick={() => onSelect(index)}
            className={cn(
              'flex flex-col gap-3 rounded-xl border bg-secondary/30 p-3.5 transition-colors',
              index === activeIndex ? 'border-primary/60' : 'border-border',
            )}
          >
            <div className="flex items-center gap-2">
              <span className="tabular flex size-7 items-center justify-center rounded-md bg-primary/15 text-xs font-semibold text-highlight">
                {index + 1}
              </span>
              <span className="text-sm font-medium text-foreground">Cena {index + 1}</span>
              <div className="ml-auto flex items-center gap-0.5">
                <label className="sr-only" htmlFor={`dur-${scene.id}`}>
                  Duração da cena {index + 1} em segundos
                </label>
                <Input
                  id={`dur-${scene.id}`}
                  type="number"
                  min={1}
                  max={60}
                  value={scene.durationSeconds}
                  onChange={(e) => {
                    const v = Math.round(Number(e.target.value))
                    if (Number.isFinite(v)) update(index, { durationSeconds: Math.min(60, Math.max(1, v)) })
                  }}
                  className="tabular h-8 w-16 text-right"
                />
                <span className="mr-1 text-xs text-muted-foreground">s</span>
                <Button variant="ghost" size="icon-sm" aria-label={`Mover cena ${index + 1} para cima`} disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Mover cena ${index + 1} para baixo`} disabled={index === scenes.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Excluir cena ${index + 1}`}
                  onClick={() => {
                    onChange(scenes.filter((_, i) => i !== index))
                    onSelect(Math.max(0, index - 1))
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>

            <SceneField id={`vis-${scene.id}`} label="Visual" value={scene.visualDescription} onChange={(visualDescription) => update(index, { visualDescription })} />
            <SceneField id={`nar-${scene.id}`} label="Narração" value={scene.narration} onChange={(narration) => update(index, { narration })} />
            <SceneField id={`mot-${scene.id}`} label="Movimento de câmera" value={scene.motion} rows={1} onChange={(motion) => update(index, { motion })} />

            {selectedImages.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Imagem de referência</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedImages.map((image, i) => {
                    const on = scene.referenceImageIds.includes(image.id)
                    return (
                      <button
                        key={image.id}
                        type="button"
                        aria-pressed={on}
                        aria-label={`Usar imagem ${i + 1} na cena ${index + 1}`}
                        onClick={() =>
                          update(index, {
                            referenceImageIds: on
                              ? scene.referenceImageIds.filter((id) => id !== image.id)
                              : [...scene.referenceImageIds, image.id],
                          })
                        }
                        className={cn(
                          'relative size-11 overflow-hidden rounded-md border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          on ? 'border-primary' : 'border-transparent opacity-50 hover:opacity-100',
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- remote CDN and data URLs */}
                        <img src={image.url} alt="" loading="lazy" className="size-full object-cover" />
                        {on && (
                          <span className="absolute inset-0 flex items-center justify-center bg-primary/30">
                            <Check className="size-3.5 text-primary-foreground" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>

      {scenes.length < MAX_SCENES && (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => {
            onChange([...scenes, blankScene(selectedImages)])
            onSelect(scenes.length)
          }}
        >
          <Plus data-icon="inline-start" aria-hidden="true" />
          Adicionar cena
        </Button>
      )}
    </div>
  )
}

function blankScene(images: ReferenceImage[]): VideoScene {
  return {
    id: newSceneId(),
    durationSeconds: 5,
    visualDescription: '',
    narration: '',
    motion: 'Câmera fixa',
    referenceImageIds: images[0] ? [images[0].id] : [],
  }
}

function SceneField({
  id,
  label,
  value,
  rows = 2,
  onChange,
}: {
  id: string
  label: string
  value: string
  rows?: number
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      <Textarea id={id} rows={rows} value={value} maxLength={600} onChange={(e) => onChange(e.target.value)} className="min-h-0 text-sm" />
    </div>
  )
}
