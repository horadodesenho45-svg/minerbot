'use client'

import { useRef, useState } from 'react'
import { Check, ImagePlus, Link2, PackageSearch, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ProductImage } from '@/components/product/product-image'
import { CatalogPicker } from '@/components/studio/catalog-picker'
import { ChoiceGroup } from '@/components/studio/choice-group'
import { formatBRL, formatPct } from '@/lib/format'
import {
  catalogItemToStudioProduct,
  emptyManualProduct,
  type StudioCatalogItem,
} from '@/lib/studio/catalog-bridge'
import { fileToReferenceDataUrl, newImageId, parseImageUrl } from '@/lib/studio/image-utils'
import type { ReferenceImage, StudioProduct } from '@/lib/studio/types'
import { cn } from '@/lib/utils'

const MAX_MANUAL_IMAGES = 6

export function ProductStep({
  product,
  catalog,
  onReplace,
  onUpdate,
}: {
  product: StudioProduct | null
  catalog: StudioCatalogItem[]
  /** Swaps the product and resets script/storyboard. */
  onReplace: (product: StudioProduct | null) => void
  /** Edits the current product in place. */
  onUpdate: (product: StudioProduct) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const source = product?.source ?? 'catalog'
  const catalogItem = product?.catalogId ? catalog.find((c) => c.id === product.catalogId) : undefined

  function choose(item: StudioCatalogItem) {
    onReplace(catalogItemToStudioProduct(item))
    setPickerOpen(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-foreground" id="product-source-label">
          Origem do produto
        </span>
        <ChoiceGroup
          label="Origem do produto"
          value={source}
          onChange={(next) => {
            if (next === source) return
            onReplace(next === 'manual' ? emptyManualProduct() : null)
          }}
          options={[
            { value: 'catalog', label: 'Do catálogo' },
            { value: 'manual', label: 'Produto próprio' },
          ]}
        />
      </div>

      {source === 'catalog' && !product && (
        <div className="flex max-h-[32rem] flex-col">
          <CatalogPicker catalog={catalog} onSelect={choose} />
        </div>
      )}

      {product?.source === 'catalog' && (
        <article className="flex flex-col gap-4 rounded-xl border border-border bg-secondary/40 p-4">
          <div className="flex gap-4">
            <ProductImage
              src={product.images[0]?.url ?? null}
              alt={product.name}
              sizes="96px"
              className="size-24 shrink-0 rounded-lg"
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">{product.categoryLabel}</span>
              <h3 className="line-clamp-3 text-sm leading-snug font-medium text-pretty text-foreground">
                {product.name}
              </h3>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <Fact
              label={catalogItem?.priceSource === 'ranking-average' ? 'Preço médio' : 'Preço'}
              value={formatBRL(product.price)}
            />
            <Fact label="Comissão" value={formatPct(product.commissionPct)} />
            <Fact
              label="Garimpo Score"
              value={product.scoreValue !== null ? String(product.scoreValue) : '—'}
              highlight
            />
          </dl>
          {product.description ? (
            <Description text={product.description} />
          ) : (
            <p className="text-xs text-muted-foreground">Este anúncio não tem descrição no catálogo.</p>
          )}
          <Button variant="outline" className="self-start" onClick={() => setPickerOpen(true)}>
            <RefreshCw data-icon="inline-start" aria-hidden="true" />
            Trocar produto
          </Button>
        </article>
      )}

      {product?.source === 'manual' && <ManualFields product={product} onUpdate={onUpdate} />}

      {product && (
        <ReferenceGallery
          product={product}
          onUpdate={onUpdate}
          editable={product.source === 'manual'}
        />
      )}

      {product && (
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm leading-relaxed">
          <Checkbox
            checked={product.imageRightsConfirmed}
            onCheckedChange={(checked) => onUpdate({ ...product, imageRightsConfirmed: checked === true })}
            className="mt-0.5"
          />
          <span className="text-muted-foreground">
            <span className="text-foreground">Tenho direito de uso comercial destas imagens.</span>{' '}
            {product.source === 'catalog'
              ? 'Imagens de anúncios pertencem ao vendedor; confirme a autorização antes de usá-las em vídeos.'
              : 'Use apenas fotos próprias ou licenciadas para uso comercial.'}
          </span>
        </label>
      )}

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-4 sm:max-w-xl">
          <DialogTitle>Escolher produto do catálogo</DialogTitle>
          <DialogDescription>
            Trocar o produto limpa o roteiro e as cenas deste projeto.
          </DialogDescription>
          <CatalogPicker catalog={catalog} onSelect={choose} selectedId={product?.catalogId} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Fact({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-background/60 px-2.5 py-2">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className={cn('tabular font-medium', highlight ? 'text-highlight' : 'text-foreground')}>{value}</dd>
    </div>
  )
}

function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <p className={cn('text-xs leading-relaxed whitespace-pre-line text-muted-foreground', !open && 'line-clamp-4')}>
        {text}
      </p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="self-start text-xs font-medium text-highlight underline-offset-4 hover:underline"
        aria-expanded={open}
      >
        {open ? 'Mostrar menos' : 'Ver descrição completa'}
      </button>
    </div>
  )
}

function ManualFields({ product, onUpdate }: { product: StudioProduct; onUpdate: (p: StudioProduct) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="manual-name">Nome do produto</Label>
        <Input
          id="manual-name"
          value={product.name}
          maxLength={160}
          required
          placeholder="Ex.: Garrafa térmica 500 ml"
          onChange={(e) => onUpdate({ ...product, name: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="manual-description">Descrição</Label>
        <Textarea
          id="manual-description"
          value={product.description ?? ''}
          maxLength={4000}
          rows={5}
          placeholder="Cole a descrição do anúncio. Os benefícios do roteiro saem só deste texto."
          onChange={(e) => onUpdate({ ...product, description: e.target.value || null })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="manual-price">Preço (R$)</Label>
        <Input
          id="manual-price"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={product.price ?? ''}
          placeholder="Opcional"
          className="max-w-40"
          onChange={(e) => {
            const value = e.target.value === '' ? null : Number(e.target.value)
            onUpdate({ ...product, price: value !== null && Number.isFinite(value) && value >= 0 ? value : null })
          }}
        />
      </div>
    </div>
  )
}

function ReferenceGallery({
  product,
  onUpdate,
  editable,
}: {
  product: StudioProduct
  onUpdate: (p: StudioProduct) => void
  editable: boolean
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const selectedCount = product.images.filter((i) => i.selected).length
  const canAdd = product.images.length < MAX_MANUAL_IMAGES

  function setImages(images: ReferenceImage[]) {
    onUpdate({ ...product, images })
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setError(null)
    setBusy(true)
    const room = MAX_MANUAL_IMAGES - product.images.length
    const added: ReferenceImage[] = []
    try {
      for (const file of Array.from(files).slice(0, room)) {
        added.push({ id: newImageId(), url: await fileToReferenceDataUrl(file), origin: 'upload', selected: true })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível adicionar a imagem.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
    if (added.length) setImages([...product.images, ...added])
    if (files.length > room) setError(`Limite de ${MAX_MANUAL_IMAGES} imagens por produto.`)
  }

  function addUrl() {
    const parsed = parseImageUrl(url)
    if (!parsed) {
      setError('Informe um endereço https:// válido.')
      return
    }
    setError(null)
    setImages([...product.images, { id: newImageId(), url: parsed, origin: 'url', selected: true }])
    setUrl('')
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="ref-gallery-title">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="ref-gallery-title" className="text-sm font-medium text-foreground">
          Imagens de referência
        </h3>
        <span className="tabular text-xs text-muted-foreground">
          {selectedCount} de {product.images.length} selecionada{selectedCount === 1 ? '' : 's'}
        </span>
      </div>

      {product.images.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          {editable ? 'Envie fotos do produto ou cole um link de imagem.' : 'Este anúncio não tem imagens no catálogo.'}
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {product.images.map((image, index) => (
            <li key={image.id} className="relative">
              <button
                type="button"
                aria-pressed={image.selected}
                aria-label={`Imagem ${index + 1}${image.selected ? ', selecionada' : ''}`}
                onClick={() =>
                  setImages(product.images.map((i) => (i.id === image.id ? { ...i, selected: !i.selected } : i)))
                }
                className={cn(
                  'relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-secondary transition outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  image.selected ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- remote CDN and data URLs */}
                <img src={image.url} alt="" loading="lazy" className="size-full object-cover" />
                {image.selected && (
                  <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                )}
              </button>
              {editable && (
                <button
                  type="button"
                  onClick={() => setImages(product.images.filter((i) => i.id !== image.id))}
                  aria-label={`Remover imagem ${index + 1}`}
                  className="absolute bottom-1.5 left-1.5 flex size-6 items-center justify-center rounded-md bg-background/85 text-muted-foreground hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <div className="flex flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            id="manual-files"
            onChange={(e) => addFiles(e.target.files)}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!canAdd || busy} onClick={() => fileRef.current?.click()}>
              <ImagePlus data-icon="inline-start" aria-hidden="true" />
              {busy ? 'Processando...' : 'Enviar fotos'}
            </Button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              addUrl()
            }}
          >
            <label className="sr-only" htmlFor="manual-url">
              Link da imagem
            </label>
            <Input
              id="manual-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              disabled={!canAdd}
            />
            <Button type="submit" variant="secondary" disabled={!canAdd || !url.trim()}>
              <Link2 data-icon="inline-start" aria-hidden="true" />
              Adicionar
            </Button>
          </form>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {!editable && product.images.length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PackageSearch className="size-3.5" aria-hidden="true" />
          Toque nas imagens para escolher quais servem de referência.
        </p>
      )}
    </section>
  )
}
