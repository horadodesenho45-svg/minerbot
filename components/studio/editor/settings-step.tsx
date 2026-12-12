'use client'

import Image from 'next/image'
import { Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { ChoiceGroup } from '@/components/studio/choice-group'
import {
  DURATION_OPTIONS,
  ENVIRONMENT_OPTIONS,
  PRESENTER_OPTIONS,
  STYLE_OPTIONS,
  STYLES_WITHOUT_PRESENTER,
  TONE_OPTIONS,
} from '@/lib/studio/options'
import type { VideoSettings } from '@/lib/studio/types'
import { cn } from '@/lib/utils'

export function SettingsStep({
  settings,
  onChange,
}: {
  settings: VideoSettings
  onChange: (patch: Partial<VideoSettings>) => void
}) {
  const presenterLocked = STYLES_WITHOUT_PRESENTER.includes(settings.style)

  return (
    <div className="flex flex-col gap-7">
      <Field label="Estilo do vídeo">
        <div role="radiogroup" aria-label="Estilo do vídeo" className="grid grid-cols-2 gap-2">
          {STYLE_OPTIONS.map((style) => {
            const checked = style.value === settings.style
            return (
              <button
                key={style.value}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() =>
                  onChange(
                    STYLES_WITHOUT_PRESENTER.includes(style.value)
                      ? { style: style.value, presenter: 'none' }
                      : { style: style.value },
                  )
                }
                className={cn(
                  'group flex flex-col overflow-hidden rounded-xl border-2 bg-secondary text-left transition outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  checked ? 'border-primary' : 'border-transparent hover:border-border',
                )}
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={style.image}
                    alt=""
                    fill
                    sizes="180px"
                    className={cn('object-cover transition duration-500', !checked && 'opacity-70 group-hover:opacity-100')}
                  />
                  {checked && (
                    <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="flex flex-col gap-0.5 p-2.5">
                  <span className="text-sm font-medium text-foreground">{style.label}</span>
                  <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{style.description}</span>
                </span>
              </button>
            )
          })}
        </div>
      </Field>

      <Field label="Duração">
        <ChoiceGroup
          label="Duração"
          value={settings.durationSeconds}
          onChange={(durationSeconds) => onChange({ durationSeconds })}
          options={DURATION_OPTIONS.map((d) => ({ value: d, label: `${d} s` }))}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Fixed label="Formato" value="9:16 vertical" />
        <Fixed label="Idioma" value="Português (Brasil)" />
      </div>

      <Field
        label="Apresentador"
        hint={presenterLocked ? 'O estilo Faceless não usa apresentador visível.' : undefined}
      >
        <ChoiceGroup
          label="Apresentador"
          value={presenterLocked ? 'none' : settings.presenter}
          disabled={presenterLocked}
          onChange={(presenter) => onChange({ presenter })}
          options={PRESENTER_OPTIONS}
        />
      </Field>

      <Field label="Ambiente">
        <ChoiceGroup
          label="Ambiente"
          value={settings.environment}
          onChange={(environment) => onChange({ environment })}
          options={ENVIRONMENT_OPTIONS}
        />
        {settings.environment === 'custom' && (
          <Input
            aria-label="Descreva o ambiente"
            value={settings.customEnvironment}
            maxLength={120}
            placeholder="Ex.: varanda com plantas, luz da tarde"
            onChange={(e) => onChange({ customEnvironment: e.target.value })}
          />
        )}
      </Field>

      <Field label="Tom de voz">
        <ChoiceGroup
          label="Tom de voz"
          value={settings.tone}
          onChange={(tone) => onChange({ tone })}
          options={TONE_OPTIONS}
        />
      </Field>

      <Field label="Áudio e legendas" hint="Preferências salvas para a geração futura.">
        <div className="flex flex-col divide-y divide-border rounded-xl border border-border">
          <Toggle label="Narração" checked={settings.narration} onChange={(narration) => onChange({ narration })} />
          <Toggle
            label="Legendas automáticas"
            checked={settings.autoSubtitles}
            onChange={(autoSubtitles) => onChange({ autoSubtitles })}
          />
          <Toggle
            label="Música de fundo"
            checked={settings.backgroundMusic}
            onChange={(backgroundMusic) => onChange({ backgroundMusic })}
          />
        </div>
      </Field>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-medium text-foreground">{label}</legend>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  )
}

function Fixed({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border px-3 py-2.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-sm text-foreground">
      {label}
      <Switch checked={checked} onCheckedChange={(v) => onChange(v === true)} />
    </label>
  )
}
