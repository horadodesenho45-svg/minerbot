'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Save, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { GeneratePanel } from '@/components/studio/editor/generate-panel'
import { PhonePreview } from '@/components/studio/editor/phone-preview'
import { ProductStep } from '@/components/studio/editor/product-step'
import { ScriptPanel } from '@/components/studio/editor/script-panel'
import { SettingsStep } from '@/components/studio/editor/settings-step'
import { StoryboardPanel } from '@/components/studio/editor/storyboard-panel'
import { useHydrated } from '@/hooks/use-hydrated'
import {
  catalogItemToStudioProduct,
  emptyManualProduct,
  type StudioCatalogItem,
} from '@/lib/studio/catalog-bridge'
import { STYLES_WITHOUT_PRESENTER } from '@/lib/studio/options'
import { StorageQuotaError, createDraftProject, projectStore } from '@/lib/studio/project-store'
import { generateScenes } from '@/lib/studio/script-generator'
import type { StudioProduct, VideoProject, VideoSettings, VideoStyle } from '@/lib/studio/types'
import { cn } from '@/lib/utils'

export interface EditorParams {
  projectId: string | null
  productId: string | null
  style: VideoStyle | null
  manual: boolean
}

const STEPS = ['Produto', 'Configuração', 'Roteiro', 'Cenas', 'Gerar'] as const
type Step = 0 | 1 | 2 | 3 | 4
type LeftTab = 0 | 1
type RightTab = 2 | 3 | 4

type Initial = { kind: 'missing' } | { kind: 'ok'; project: VideoProject; saved: boolean }

function resolveInitial(catalog: StudioCatalogItem[], params: EditorParams): Initial {
  if (params.projectId) {
    const project = projectStore.get(params.projectId)
    return project ? { kind: 'ok', project, saved: true } : { kind: 'missing' }
  }
  const item = params.productId ? catalog.find((c) => c.id === params.productId) : undefined
  const product = item ? catalogItemToStudioProduct(item) : params.manual ? emptyManualProduct() : null
  const project = createDraftProject(product)
  if (params.style) {
    project.settings.style = params.style
    if (STYLES_WITHOUT_PRESENTER.includes(params.style)) project.settings.presenter = 'none'
  }
  return { kind: 'ok', project, saved: false }
}

export function StudioEditor({ catalog, params }: { catalog: StudioCatalogItem[]; params: EditorParams }) {
  const hydrated = useHydrated()
  if (!hydrated) return <EditorSkeleton />
  return <EditorLoader catalog={catalog} params={params} />
}

function EditorLoader({ catalog, params }: { catalog: StudioCatalogItem[]; params: EditorParams }) {
  const [initial] = useState(() => resolveInitial(catalog, params))
  if (initial.kind === 'missing') {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground">Projeto não encontrado</h2>
        <p className="text-sm text-muted-foreground">
          Ele pode ter sido excluído ou salvo em outro navegador.
        </p>
        <Button nativeButton={false} render={<Link href="/projetos" />}>
          Ver meus projetos
        </Button>
      </div>
    )
  }
  return <Editor catalog={catalog} initialProject={initial.project} initiallySaved={initial.saved} />
}

function autoName(product: StudioProduct | null) {
  return product?.name.trim() ? `Vídeo · ${product.name.trim().slice(0, 48)}` : 'Novo vídeo'
}

function Editor({
  catalog,
  initialProject,
  initiallySaved,
}: {
  catalog: StudioCatalogItem[]
  initialProject: VideoProject
  initiallySaved: boolean
}) {
  const initialStep: Step = initialProject.scenes.length ? 3 : initialProject.script ? 2 : 0
  const [project, setProject] = useState(initialProject)
  const [savedJson, setSavedJson] = useState<string | null>(initiallySaved ? JSON.stringify(initialProject) : null)
  const [step, setStep] = useState<Step>(initialStep)
  const [leftTab, setLeftTab] = useState<LeftTab>(0)
  const [rightTab, setRightTab] = useState<RightTab>(initialStep >= 2 ? (initialStep as RightTab) : 2)
  const [activeScene, setActiveScene] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const projectJson = useMemo(() => JSON.stringify(project), [project])
  const dirty = savedJson !== projectJson
  const sceneIndex = Math.min(activeScene, Math.max(0, project.scenes.length - 1))

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function goTo(next: Step) {
    setStep(next)
    if (next <= 1) setLeftTab(next as LeftTab)
    else setRightTab(next as RightTab)
  }

  function replaceProduct(product: StudioProduct | null) {
    setProject((p) => ({
      ...p,
      product,
      script: null,
      scenes: [],
      name: p.name === autoName(p.product) ? autoName(product) : p.name,
    }))
    setActiveScene(0)
  }

  function updateProduct(product: StudioProduct) {
    const ids = new Set(product.images.map((i) => i.id))
    setProject((p) => ({
      ...p,
      product,
      name: p.name === autoName(p.product) ? autoName(product) : p.name,
      scenes: p.scenes.map((s) => ({ ...s, referenceImageIds: s.referenceImageIds.filter((id) => ids.has(id)) })),
    }))
  }

  function updateSettings(patch: Partial<VideoSettings>) {
    setProject((p) => ({ ...p, settings: { ...p.settings, ...patch } }))
  }

  function save() {
    try {
      const saved = projectStore.save({ ...project, name: project.name.trim() || autoName(project.product) })
      setProject(saved)
      setSavedJson(JSON.stringify(saved))
      setSaveError(null)
      window.history.replaceState(null, '', `/estudio/criar?projeto=${encodeURIComponent(saved.id)}`)
    } catch (e) {
      setSaveError(e instanceof StorageQuotaError ? e.message : 'Não foi possível salvar o projeto.')
    }
  }

  const done = [
    Boolean(project.product?.name.trim() && project.product.images.some((i) => i.selected)),
    true,
    Boolean(project.script),
    project.scenes.length > 0,
    false,
  ]

  const preview = (
    <PhonePreview project={project} activeIndex={sceneIndex} onSelect={setActiveScene} onEditSettings={() => goTo(1)} />
  )

  return (
    <div className="@container flex flex-col gap-5">
      <header className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Voltar ao Estúdio" nativeButton={false} render={<Link href="/estudio" />}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <label className="sr-only" htmlFor="project-name">
            Nome do projeto
          </label>
          <Input
            id="project-name"
            value={project.name}
            maxLength={120}
            onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
            className="h-10 max-w-md border-transparent bg-transparent text-base font-semibold hover:border-border focus-visible:border-ring dark:bg-transparent"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {dirty ? 'Alterações não salvas' : 'Salvo neste navegador'}
          </span>
          <Button variant="outline" className="@3xl:hidden" onClick={() => setPreviewOpen(true)}>
            <Smartphone data-icon="inline-start" aria-hidden="true" />
            Prévia
          </Button>
          <Button onClick={save} disabled={!dirty && savedJson !== null}>
            <Save data-icon="inline-start" aria-hidden="true" />
            Salvar projeto
          </Button>
        </div>
      </header>
      {saveError && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-foreground">
          {saveError}
        </p>
      )}

      <nav aria-label="Etapas do projeto">
        <ol className="grid grid-cols-5 gap-1.5">
          {STEPS.map((label, i) => {
            const current = i === step
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => goTo(i as Step)}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'flex w-full flex-col gap-2 rounded-lg px-1 pt-1 pb-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  )}
                >
                  <span
                    className={cn(
                      'h-1 w-full rounded-full transition-colors',
                      current ? 'bg-primary' : done[i] ? 'bg-highlight/50' : 'bg-secondary',
                    )}
                  />
                  <span className={cn('flex items-center gap-1.5 text-xs', current ? 'text-foreground' : 'text-muted-foreground')}>
                    {done[i] && !current ? (
                      <Check className="size-3.5 shrink-0 text-highlight" aria-hidden="true" />
                    ) : (
                      <span className="tabular">{i + 1}</span>
                    )}
                    <span className={cn('truncate', !current && 'hidden @2xl:inline')}>{label}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1fr)_17.5rem] @6xl:grid-cols-[22rem_minmax(0,1fr)_26rem]">
        <Panel
          className={cn(step <= 1 ? 'block' : 'hidden @6xl:block')}
          tabs={[
            { step: 0, label: 'Produto' },
            { step: 1, label: 'Configuração' },
          ]}
          active={leftTab}
          onTab={(s) => goTo(s as Step)}
        >
          {leftTab === 0 ? (
            <ProductStep product={project.product} catalog={catalog} onReplace={replaceProduct} onUpdate={updateProduct} />
          ) : (
            <SettingsStep settings={project.settings} onChange={updateSettings} />
          )}
        </Panel>

        <aside aria-label="Prévia" className="hidden @3xl:sticky @3xl:top-4 @3xl:order-last @3xl:block @6xl:order-none">
          {preview}
        </aside>

        <Panel
          className={cn(step >= 2 ? 'block' : 'hidden @6xl:block')}
          tabs={[
            { step: 2, label: 'Roteiro' },
            { step: 3, label: 'Cenas' },
            { step: 4, label: 'Gerar' },
          ]}
          active={rightTab}
          onTab={(s) => goTo(s as Step)}
        >
          {rightTab === 2 && (
            <ScriptPanel
              product={project.product}
              settings={project.settings}
              script={project.script}
              hasScenes={project.scenes.length > 0}
              onChange={(script) => setProject((p) => ({ ...p, script }))}
              onBuildStoryboard={() => {
                if (!project.script || !project.product) return
                setProject((p) => ({ ...p, scenes: generateScenes(p.script!, p.product!, p.settings) }))
                setActiveScene(0)
                goTo(3)
              }}
              onGoToProduct={() => goTo(0)}
            />
          )}
          {rightTab === 3 && (
            <StoryboardPanel
              scenes={project.scenes}
              images={project.product?.images ?? []}
              targetSeconds={project.settings.durationSeconds}
              hasScript={Boolean(project.script)}
              activeIndex={sceneIndex}
              onChange={(scenes) => setProject((p) => ({ ...p, scenes }))}
              onSelect={setActiveScene}
              onGoToScript={() => goTo(2)}
            />
          )}
          {rightTab === 4 && <GeneratePanel project={project} />}
        </Panel>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button variant="ghost" disabled={step === 0} onClick={() => goTo((step - 1) as Step)}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Voltar
        </Button>
        {step < 4 && (
          <Button variant="secondary" onClick={() => goTo((step + 1) as Step)}>
            {STEPS[step + 1]}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        )}
      </div>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto p-6">
          <SheetTitle className="sr-only">Prévia do vídeo</SheetTitle>
          {preview}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Panel({
  tabs,
  active,
  onTab,
  className,
  children,
}: {
  tabs: { step: number; label: string }[]
  active: number
  onTab: (step: number) => void
  className?: string
  children: React.ReactNode
}) {
  const current = tabs.find((t) => t.step === active)
  return (
    <section aria-label={current?.label} className={cn('min-w-0 rounded-2xl border border-border bg-card', className)}>
      <div className="flex items-center gap-1 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground @6xl:sr-only">{current?.label}</h2>
        <div className="hidden gap-1 @6xl:flex" role="group" aria-label="Seções">
          {tabs.map((t) => (
            <button
              key={t.step}
              type="button"
              aria-pressed={t.step === active}
              onClick={() => onTab(t.step)}
              className={cn(
                'rounded-md px-2.5 py-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                t.step === active ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="studio-rise p-4" key={active}>
        {children}
      </div>
    </section>
  )
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Carregando editor">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-6 w-full" />
      <div className="grid gap-5 md:grid-cols-[1fr_17.5rem]">
        <Skeleton className="h-[28rem] rounded-2xl" />
        <Skeleton className="hidden h-[28rem] rounded-[2rem] md:block" />
      </div>
    </div>
  )
}
