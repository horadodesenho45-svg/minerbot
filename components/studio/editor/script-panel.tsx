'use client'

import { useState } from 'react'
import { Check, Copy, Clapperboard, FileText, Loader2, Plus, Shuffle, Sparkles, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SCRIPT_VARIANT_COUNT, generateScript, scriptToText } from '@/lib/studio/script-generator'
import { isAiSource, scriptProviderLabel, scriptSourceOf } from '@/lib/studio/script-source'
import type { StudioProduct, VideoScript, VideoSettings } from '@/lib/studio/types'

interface AiError {
  httpStatus: number
  code: string
  message: string
  issues?: { field: string; excerpt: string; message: string }[]
  draft?: VideoScript
}

const FIELD_LABELS: Record<string, string> = {
  hook: 'Gancho',
  intro: 'Apresentação',
  benefits: 'Benefícios',
  development: 'Desenvolvimento',
  cta: 'CTA',
  claims: 'Evidências',
}

type TextField = 'hook' | 'intro' | 'development' | 'cta'

const FIELDS: { key: TextField; label: string; rows: number }[] = [
  { key: 'hook', label: 'Gancho inicial', rows: 2 },
  { key: 'intro', label: 'Apresentação do produto', rows: 3 },
  { key: 'development', label: 'Desenvolvimento', rows: 4 },
  { key: 'cta', label: 'Chamada para ação', rows: 2 },
]

export function ScriptPanel({
  product,
  settings,
  script,
  hasScenes,
  onChange,
  onBuildStoryboard,
  onGoToProduct,
}: {
  product: StudioProduct | null
  settings: VideoSettings
  script: VideoScript | null
  hasScenes: boolean
  onChange: (script: VideoScript) => void
  onBuildStoryboard: () => void
  onGoToProduct: () => void
}) {
  const [confirm, setConfirm] = useState<'variant' | 'storyboard' | null>(null)
  const [copied, setCopied] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<AiError | null>(null)
  const ready = Boolean(product?.name.trim())

  async function generateWithAi(variant: number) {
    if (!product || aiLoading) return
    setAiLoading(true)
    setAiError(null)
    try {
      const res = await fetch('/api/studio/script', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          variant,
          product: {
            name: product.name,
            description: product.description,
            price: product.price,
            categoryLabel: product.categoryLabel,
          },
          settings,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.script) {
        setAiError({
          httpStatus: data?.error?.httpStatus ?? res.status,
          code: data?.error?.code ?? 'UNKNOWN',
          message: data?.error?.message ?? 'Não foi possível gerar o roteiro com a IA.',
          issues: Array.isArray(data?.error?.issues) ? data.error.issues : undefined,
          draft: data?.draft ?? undefined,
        })
        return
      }
      onChange(data.script as VideoScript)
    } catch {
      setAiError({ httpStatus: 0, code: 'NETWORK_ERROR', message: 'Sem conexão com o servidor.' })
    } finally {
      setAiLoading(false)
    }
  }

  const validationFailed = aiError?.code === 'VALIDATION_FAILED'
  const aiErrorBox = aiError && (
    <div role="alert" className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs leading-relaxed text-foreground">
      <p>
        <span className="font-medium">
          {validationFailed ? 'Roteiro reprovado na checagem de fatos' : 'IA indisponível'} ({aiError.code}
          {aiError.httpStatus && !validationFailed ? ` · HTTP ${aiError.httpStatus}` : ''}).
        </span>{' '}
        {aiError.message} {validationFailed ? '' : 'Você pode usar o template local.'}
      </p>
      {aiError.issues && aiError.issues.length > 0 && (
        <ul className="flex flex-col gap-1">
          {aiError.issues.slice(0, 6).map((issue, i) => (
            <li key={i}>
              <span className="font-medium">{FIELD_LABELS[issue.field] ?? issue.field}:</span> {`"${issue.excerpt}"`} — {issue.message}
            </li>
          ))}
        </ul>
      )}
      {aiError.draft && (
        <Button
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => {
            onChange({ ...aiError.draft!, origin: 'edited' })
            setAiError(null)
          }}
        >
          Abrir rascunho para editar manualmente
        </Button>
      )}
    </div>
  )

  if (!ready || !product) {
    return (
      <Empty
        title="Escolha um produto primeiro"
        text="O roteiro é montado a partir do nome e da descrição do produto."
        action={<Button variant="outline" onClick={onGoToProduct}>Ir para produto</Button>}
      />
    )
  }

  if (!script) {
    return (
      <Empty
        title="Nenhum roteiro ainda"
        text="Geramos uma estrutura com gancho, apresentação, benefícios do anúncio e CTA. A IA usa só os dados do produto; revise antes de usar."
        action={
          <div className="flex w-full flex-col gap-3">
            {aiErrorBox}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => generateWithAi(0)} disabled={aiLoading}>
                {aiLoading ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden="true" /> : <Sparkles data-icon="inline-start" aria-hidden="true" />}
                {aiLoading ? 'Gerando com IA…' : 'Gerar com IA'}
              </Button>
              <Button variant="outline" onClick={() => onChange(generateScript(product, settings, 0))} disabled={aiLoading}>
                <FileText data-icon="inline-start" aria-hidden="true" />
                Usar template local
              </Button>
            </div>
          </div>
        }
      />
    )
  }

  const edit = (patch: Partial<VideoScript>) => onChange({ ...script, ...patch, origin: 'edited' })
  const source = scriptSourceOf(script)
  const isAi = isAiSource(source)
  const providerLabel = scriptProviderLabel(script)

  function newVariant() {
    if (script!.origin === 'edited' && confirm !== 'variant') return setConfirm('variant')
    setConfirm(null)
    if (isAi) return generateWithAi(script!.templateVariant + 1)
    onChange(generateScript(product!, settings, (script!.templateVariant + 1) % SCRIPT_VARIANT_COUNT))
  }

  function buildStoryboard() {
    if (hasScenes && confirm !== 'storyboard') return setConfirm('storyboard')
    setConfirm(null)
    onBuildStoryboard()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(scriptToText(script!))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">
          {isAi
            ? `${providerLabel} · variação ${script.templateVariant + 1}`
            : `Modelo ${script.templateVariant + 1} de ${SCRIPT_VARIANT_COUNT}`}
        </Badge>
        <Badge variant="outline">
          {script.origin === 'edited' ? 'Editado por você' : isAi ? 'Gerado por IA · revise' : 'Template local, sem IA'}
        </Badge>
      </div>
      {aiErrorBox}

      {FIELDS.slice(0, 2).map((f) => (
        <ScriptField key={f.key} id={f.key} label={f.label} rows={f.rows} value={script[f.key]} onChange={(v) => edit({ [f.key]: v })} />
      ))}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-foreground">Benefícios do anúncio</legend>
        {script.benefits.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
            Não encontramos benefícios explícitos na descrição. Adicione apenas o que o anúncio realmente promete.
          </p>
        )}
        {script.benefits.map((benefit, index) => (
          <div key={index} className="flex gap-2">
            <Input
              aria-label={`Benefício ${index + 1}`}
              value={benefit}
              maxLength={200}
              onChange={(e) => edit({ benefits: script.benefits.map((b, i) => (i === index ? e.target.value : b)) })}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remover benefício ${index + 1}`}
              onClick={() => edit({ benefits: script.benefits.filter((_, i) => i !== index) })}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        ))}
        {script.benefits.length < 6 && (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => edit({ benefits: [...script.benefits, ''] })}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Adicionar benefício
          </Button>
        )}
      </fieldset>

      {FIELDS.slice(2).map((f) => (
        <ScriptField key={f.key} id={f.key} label={f.label} rows={f.rows} value={script[f.key]} onChange={(v) => edit({ [f.key]: v })} />
      ))}

      {confirm && (
        <p role="alert" className="rounded-lg border border-chart-4/40 bg-chart-4/10 p-3 text-xs leading-relaxed text-foreground">
          {confirm === 'variant'
            ? 'A nova variação substitui suas edições no roteiro. Clique de novo para confirmar.'
            : 'Remontar o storyboard substitui as cenas atuais. Clique de novo para confirmar.'}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={buildStoryboard}>
          <Clapperboard data-icon="inline-start" aria-hidden="true" />
          {confirm === 'storyboard' ? 'Confirmar e remontar' : hasScenes ? 'Remontar storyboard' : 'Montar storyboard'}
        </Button>
        <Button variant="outline" onClick={newVariant} disabled={aiLoading}>
          {aiLoading ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden="true" /> : <Shuffle data-icon="inline-start" aria-hidden="true" />}
          {aiLoading ? 'Gerando…' : confirm === 'variant' ? 'Confirmar variação' : 'Nova variação'}
        </Button>
        <Button variant="ghost" onClick={copy} aria-live="polite">
          {copied ? <Check data-icon="inline-start" aria-hidden="true" /> : <Copy data-icon="inline-start" aria-hidden="true" />}
          {copied ? 'Copiado' : 'Copiar roteiro'}
        </Button>
      </div>
    </div>
  )
}

function ScriptField({
  id,
  label,
  rows,
  value,
  onChange,
}: {
  id: string
  label: string
  rows: number
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`script-${id}`}>{label}</Label>
      <Textarea id={`script-${id}`} rows={rows} value={value} maxLength={1200} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export function Empty({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-5">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{text}</p>
      {action}
    </div>
  )
}
