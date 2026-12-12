'use client'

import { useState } from 'react'
import { Check, Copy, Clapperboard, FileText, Plus, Shuffle, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SCRIPT_VARIANT_COUNT, generateScript, scriptToText } from '@/lib/studio/script-generator'
import type { StudioProduct, VideoScript, VideoSettings } from '@/lib/studio/types'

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
  const ready = Boolean(product?.name.trim())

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
        text="Geramos uma estrutura com gancho, apresentação, benefícios do anúncio e CTA. Você edita tudo depois."
        action={
          <Button onClick={() => onChange(generateScript(product, settings, 0))}>
            <FileText data-icon="inline-start" aria-hidden="true" />
            Gerar roteiro
          </Button>
        }
      />
    )
  }

  const edit = (patch: Partial<VideoScript>) => onChange({ ...script, ...patch, origin: 'edited' })

  function newVariant() {
    if (script!.origin === 'edited' && confirm !== 'variant') return setConfirm('variant')
    setConfirm(null)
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
          Modelo {script.templateVariant + 1} de {SCRIPT_VARIANT_COUNT}
        </Badge>
        <Badge variant="outline">{script.origin === 'edited' ? 'Editado por você' : 'Template local, sem IA'}</Badge>
      </div>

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
        <Button variant="outline" onClick={newVariant}>
          <Shuffle data-icon="inline-start" aria-hidden="true" />
          {confirm === 'variant' ? 'Confirmar variação' : 'Nova variação'}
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
