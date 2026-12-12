import type {
  Environment,
  Presenter,
  Tone,
  VideoDuration,
  VideoSettings,
  VideoStyle,
} from './types'

export interface StyleOption {
  value: VideoStyle
  label: string
  description: string
  image: string
}

export const STYLE_OPTIONS: StyleOption[] = [
  { value: 'ugc', label: 'UGC natural', description: 'Gravação espontânea, como um criador real filmando no celular.', image: '/studio/styles/ugc.png' },
  { value: 'review', label: 'Review de produto', description: 'Avaliação estruturada com pontos do anúncio em destaque.', image: '/studio/styles/review.png' },
  { value: 'demo', label: 'Demonstração', description: 'Mostra o produto em uso, passo a passo.', image: '/studio/styles/demo.png' },
  { value: 'cinematic', label: 'Comercial cinematográfico', description: 'Planos elaborados, luz dramática e ritmo de comercial.', image: '/studio/styles/cinematic.png' },
  { value: 'unboxing', label: 'Unboxing', description: 'Abertura da embalagem e primeira impressão do item.', image: '/studio/styles/unboxing.png' },
  { value: 'faceless', label: 'Faceless', description: 'Apenas mãos e produto, sem apresentador visível.', image: '/studio/styles/faceless.png' },
  { value: 'avatar', label: 'Avatar IA', description: 'Apresentador digital narrando o produto.', image: '/studio/styles/avatar.png' },
]

export const DURATION_OPTIONS: VideoDuration[] = [15, 30, 45, 60]

export const PRESENTER_OPTIONS: { value: Presenter; label: string }[] = [
  { value: 'woman', label: 'Mulher adulta' },
  { value: 'man', label: 'Homem adulto' },
  { value: 'none', label: 'Sem apresentador' },
]

export const ENVIRONMENT_OPTIONS: { value: Environment; label: string }[] = [
  { value: 'bedroom', label: 'Quarto' },
  { value: 'living-room', label: 'Sala de estar' },
  { value: 'kitchen', label: 'Cozinha' },
  { value: 'studio', label: 'Estúdio profissional' },
  { value: 'outdoor', label: 'Ambiente externo' },
  { value: 'custom', label: 'Personalizado' },
]

export const TONE_OPTIONS: { value: Tone; label: string }[] = [
  { value: 'natural', label: 'Natural e espontâneo' },
  { value: 'persuasive', label: 'Persuasivo' },
  { value: 'informative', label: 'Informativo' },
  { value: 'casual', label: 'Descontraído' },
  { value: 'pro-review', label: 'Review profissional' },
]

export const DEFAULT_SETTINGS: VideoSettings = {
  style: 'ugc',
  durationSeconds: 30,
  aspectRatio: '9:16',
  language: 'pt-BR',
  presenter: 'woman',
  environment: 'living-room',
  customEnvironment: '',
  tone: 'natural',
  narration: true,
  autoSubtitles: true,
  backgroundMusic: true,
}

/** Styles that never show a person on camera. */
export const STYLES_WITHOUT_PRESENTER: VideoStyle[] = ['faceless']

export function styleLabel(v: VideoStyle) {
  return STYLE_OPTIONS.find((o) => o.value === v)?.label ?? v
}
export function presenterLabel(v: Presenter) {
  return PRESENTER_OPTIONS.find((o) => o.value === v)?.label ?? v
}
export function environmentLabel(s: Pick<VideoSettings, 'environment' | 'customEnvironment'>) {
  if (s.environment === 'custom') return s.customEnvironment.trim() || 'Personalizado'
  return ENVIRONMENT_OPTIONS.find((o) => o.value === s.environment)?.label ?? s.environment
}
export function toneLabel(v: Tone) {
  return TONE_OPTIONS.find((o) => o.value === v)?.label ?? v
}
