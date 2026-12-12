'use client'

import { useState } from 'react'
import { CircleAlert, CircleCheck, Download, Plug, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { environmentLabel, presenterLabel, styleLabel, toneLabel } from '@/lib/studio/options'
import {
  PROVIDER_CATALOG,
  PROVIDER_NOT_CONNECTED_MESSAGE,
  buildGenerationRequest,
  getActiveVideoProvider,
  validateProjectForGeneration,
} from '@/lib/studio/providers'
import { totalDuration } from '@/lib/studio/script-generator'
import type { VideoProject } from '@/lib/studio/types'

export function GeneratePanel({ project }: { project: VideoProject }) {
  const [message, setMessage] = useState<string | null>(null)
  const validation = validateProjectForGeneration(project)
  const provider = getActiveVideoProvider()
  const { settings } = project
  const onOff = (v: boolean) => (v ? 'Sim' : 'Não')

  function generate() {
    if (!validation.ok) {
      setMessage('Resolva os itens pendentes antes de gerar.')
      return
    }
    if (!provider) setMessage(PROVIDER_NOT_CONNECTED_MESSAGE)
  }

  function exportBriefing() {
    const request = buildGenerationRequest(project)
    if (!request) return
    const blob = new Blob([JSON.stringify(request, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) || 'projeto'}.briefing.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const summary: [string, string][] = [
    ['Produto', project.product?.name || '—'],
    ['Estilo', styleLabel(settings.style)],
    ['Duração', `${settings.durationSeconds} s (cenas: ${totalDuration(project.scenes)} s)`],
    ['Formato', '9:16 · Português (Brasil)'],
    ['Apresentador', presenterLabel(settings.presenter)],
    ['Ambiente', environmentLabel(settings)],
    ['Tom', toneLabel(settings.tone)],
    ['Narração / Legendas / Música', `${onOff(settings.narration)} / ${onOff(settings.autoSubtitles)} / ${onOff(settings.backgroundMusic)}`],
  ]

  return (
    <div className="flex flex-col gap-5">
      <dl className="flex flex-col divide-y divide-border rounded-xl border border-border text-sm">
        {summary.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 px-3 py-2.5">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="line-clamp-2 text-right text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="checklist-title" className="flex flex-col gap-2">
        <h3 id="checklist-title" className="text-sm font-medium text-foreground">
          Checklist
        </h3>
        {validation.ok ? (
          <p className="flex items-center gap-2 text-sm text-chart-3">
            <CircleCheck className="size-4" aria-hidden="true" />
            Projeto completo e pronto para gerar.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {validation.issues.map((issue) => (
              <li key={issue} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-chart-4" aria-hidden="true" />
                {issue}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex items-center gap-3 rounded-xl border border-border p-3" aria-label="Provedor de vídeo">
        <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
          <Plug className="size-4" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium text-foreground">{PROVIDER_CATALOG[0].displayName}</span>
          <span className="text-xs text-muted-foreground">Provedor de vídeo planejado</span>
        </div>
        <Badge variant="outline">{provider ? 'Conectado' : 'Não conectado'}</Badge>
      </section>

      <div className="flex flex-col gap-2">
        <Button size="lg" onClick={generate}>
          <Sparkles data-icon="inline-start" aria-hidden="true" />
          Gerar vídeo
        </Button>
        <Button variant="outline" onClick={exportBriefing} disabled={!project.product}>
          <Download data-icon="inline-start" aria-hidden="true" />
          Exportar briefing (JSON)
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm leading-relaxed text-pretty text-muted-foreground">
        {message}
      </p>
    </div>
  )
}
