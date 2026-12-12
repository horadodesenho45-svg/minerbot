'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const total = images.length
  const current = images[index] ?? null
  const go = (delta: number) => setIndex((i) => (i + delta + total) % total)

  if (total === 0) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-dashed border-border p-3">
        <ProductImage src={null} alt={name} sizes="64px" className="size-16 shrink-0 rounded-md" />
        <p className="text-xs leading-relaxed text-muted-foreground">Nenhuma imagem disponível para este produto.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block overflow-hidden rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label={`Ampliar imagem ${index + 1} de ${total}`}
      >
        <ProductImage
          src={current}
          alt={`${name} — imagem ${index + 1} de ${total}`}
          sizes="(min-width: 1024px) 400px, 100vw"
          eager
          className="aspect-square w-full"
        />
        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-background/80 px-2 py-1 text-xs text-foreground opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <Expand className="size-3.5" aria-hidden="true" />
          Ampliar
        </span>
      </button>

      {total > 1 && (
        <ul className="grid grid-cols-5 gap-2" aria-label="Miniaturas da galeria">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Mostrar imagem ${i + 1} de ${total}`}
                aria-current={i === index}
                className={cn(
                  'block w-full overflow-hidden rounded-md border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  i === index ? 'border-primary' : 'border-border opacity-70 hover:opacity-100',
                )}
              >
                <ProductImage src={src} alt="" sizes="80px" className="aspect-square w-full" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-w-3xl gap-3 p-3 sm:p-4"
          onKeyDown={(e) => {
            if (total < 2) return
            if (e.key === 'ArrowRight') go(1)
            if (e.key === 'ArrowLeft') go(-1)
          }}
        >
          <div className="flex flex-col gap-0.5 pr-10">
            <DialogTitle className="line-clamp-1">{name}</DialogTitle>
            <DialogDescription>
              Imagem {index + 1} de {total} · use as setas do teclado para navegar
            </DialogDescription>
          </div>
          <div className="relative">
            <ProductImage
              src={current}
              alt={`${name} — imagem ${index + 1} de ${total}`}
              sizes="(min-width: 768px) 768px, 100vw"
              eager
              fit="contain"
              className="aspect-square max-h-[75vh] w-full rounded-lg"
            />
            {total > 1 && (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => go(-1)}
                  aria-label="Imagem anterior"
                  className="absolute top-1/2 left-2 -translate-y-1/2"
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => go(1)}
                  aria-label="Próxima imagem"
                  className="absolute top-1/2 right-2 -translate-y-1/2"
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
