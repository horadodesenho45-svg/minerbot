import { environmentLabel } from './options'
import type { StudioProduct, Tone, VideoScene, VideoScript, VideoSettings, VideoStyle } from './types'

/**
 * Local, template-based script and storyboard generation.
 * Rules: only facts present in the product data are used. No invented
 * benefits, discounts, testimonials, personal experiences or results.
 */

const MAX_BENEFITS = 4
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function shortProductName(name: string, maxWords = 6): string {
  const words = name.replace(/\s+/g, ' ').trim().split(' ')
  return words.length <= maxWords ? words.join(' ') : `${words.slice(0, maxWords).join(' ')}…`
}

/**
 * Pulls benefit-like statements verbatim from the listing description:
 * bullet lines or sentences of a readable length. Returns [] when the
 * description is missing so the UI asks the user to fill them in.
 */
const STORE_BOILERPLATE =
  /\b(bem[- ]?vind[oa]s?|nossa loja|somos uma loja|loja respons[aá]vel|atendimento|entre em contato|contate-nos|fale conosco|avalia[çc][aã]o de 5|5 estrelas|desejamos que|obrigad[oa] por|agradecemos|siga (a|nossa)|chat|reembolso|devolu[çc][aã]o|garantia de satisfa|embala(mos|gem segura)|antes do envio|durante o transporte|prazo de entrega|frete|envio r[aá]pido|enviamos)/i

export function extractListedBenefits(description: string | null): string[] {
  if (!description) return []
  const candidates = description
    .split(/\n+|(?<=[.!?])\s+/)
    .map((line) =>
      line
        .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
        .replace(/^[\s•\-–*✓✔·【】\[\]\d.):]+/, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((line) => line.length >= 20 && line.length <= 160)
    .filter((line) => !/https?:\/\//i.test(line))
    .filter((line) => !STORE_BOILERPLATE.test(line))
    .filter((line) => !line.endsWith(':'))
  const unique: string[] = []
  for (const line of candidates) {
    const key = line.toLowerCase()
    if (!unique.some((u) => u.toLowerCase() === key)) unique.push(line)
    if (unique.length === MAX_BENEFITS) break
  }
  return unique
}

const HOOKS: Record<Tone, ((p: string) => string)[]> = {
  natural: [
    (p) => `Deixa eu te mostrar esse produto: ${p}.`,
    (p) => `Sabe aquele produto que aparece no TikTok Shop? Esse aqui é o ${p}.`,
    (p) => `Vem ver de perto o ${p}.`,
  ],
  persuasive: [
    (p) => `Se você está procurando um ${p}, presta atenção nos próximos segundos.`,
    (p) => `Antes de escolher o seu, veja o que o anúncio do ${p} informa.`,
    (p) => `Esse é o ${p} — veja os detalhes antes de decidir.`,
  ],
  informative: [
    (p) => `Em poucos segundos: o que o anúncio do ${p} informa.`,
    (p) => `Ficha rápida do ${p}.`,
    (p) => `Vamos aos fatos sobre o ${p}.`,
  ],
  casual: [
    (p) => `Olha só o que tem no TikTok Shop: ${p}!`,
    (p) => `Bora conhecer o ${p}?`,
    (p) => `Para tudo e vem ver o ${p}.`,
  ],
  'pro-review': [
    (p) => `Análise do anúncio: ${p}.`,
    (p) => `Review objetivo do ${p}, com base nas informações do anúncio.`,
    (p) => `Vamos analisar o ${p} ponto a ponto.`,
  ],
}

const CTAS: ((hasPrice: boolean) => string)[] = [
  (hasPrice) =>
    `Toque no link do produto para ver os detalhes${hasPrice ? ' e o preço atualizado' : ''} no TikTok Shop.`,
  () => 'Quer ver as fotos e as informações completas? O link do produto está aqui no vídeo.',
  () => 'Confira o anúncio completo no TikTok Shop pelo link do produto.',
]

const DEVELOPMENT: Record<VideoStyle, string> = {
  ugc: 'Mostre o produto no dia a dia, de forma espontânea, destacando apenas o que aparece no anúncio.',
  review: 'Apresente cada ponto do anúncio com calma, mostrando o detalhe correspondente do produto.',
  demo: 'Demonstre o uso do produto passo a passo, mostrando cada parte em close.',
  cinematic: 'Sequência de planos detalhados do produto com iluminação marcante e movimentos lentos.',
  unboxing: 'Abra a embalagem e apresente cada item exatamente como aparece nas imagens do anúncio.',
  faceless: 'Somente mãos e produto em cena, com foco nos detalhes visíveis nas imagens.',
  avatar: 'O avatar apresenta o produto lendo as informações do anúncio, com as imagens ao fundo.',
}

export function generateScript(product: StudioProduct, settings: VideoSettings, variant = 0): VideoScript {
  const name = shortProductName(product.name)
  const hooks = HOOKS[settings.tone]
  const hook = hooks[variant % hooks.length](name)
  const hasPrice = product.price !== null
  const intro = [
    `Este é o ${product.name}.`,
    product.categoryLabel ? `Categoria: ${product.categoryLabel}.` : null,
    hasPrice ? `Preço consultado no anúncio: ${brl.format(product.price!)} (pode mudar).` : null,
  ]
    .filter(Boolean)
    .join(' ')
  return {
    hook,
    intro,
    benefits: extractListedBenefits(product.description),
    development: DEVELOPMENT[settings.style],
    cta: CTAS[variant % CTAS.length](hasPrice),
    origin: 'template',
    templateVariant: variant,
  }
}

export const SCRIPT_VARIANT_COUNT = 3

export function scriptToText(script: VideoScript): string {
  const benefits = script.benefits.length
    ? script.benefits.map((b) => `• ${b}`).join('\n')
    : '• (Nenhum benefício encontrado no anúncio — adicione manualmente.)'
  return [
    `GANCHO\n${script.hook}`,
    `APRESENTAÇÃO\n${script.intro}`,
    `BENEFÍCIOS INFORMADOS NO ANÚNCIO\n${benefits}`,
    `DESENVOLVIMENTO\n${script.development}`,
    `CHAMADA PARA AÇÃO\n${script.cta}`,
  ].join('\n\n')
}

/* ---------- Storyboard ---------- */

const BENEFIT_SCENES_BY_DURATION: Record<number, number> = { 15: 1, 30: 2, 45: 3, 60: 4 }

const MOTION: Record<VideoStyle, string[]> = {
  ugc: ['Câmera na mão, leve tremor natural', 'Aproximação rápida do produto', 'Plano selfie, câmera frontal'],
  review: ['Plano médio estável', 'Zoom lento no detalhe', 'Corte seco para close'],
  demo: ['Plano detalhe acompanhando as mãos', 'Câmera fixa de cima (top shot)', 'Pan lateral lento'],
  cinematic: ['Dolly-in lento', 'Órbita 180° ao redor do produto', 'Rack focus do fundo para o produto'],
  unboxing: ['Top shot fixo sobre a embalagem', 'Aproximação ao abrir a caixa', 'Close nos itens retirados'],
  faceless: ['Close nas mãos manuseando o produto', 'Câmera fixa de cima', 'Pan lento acompanhando o produto'],
  avatar: ['Plano médio frontal do avatar', 'Corte para imagem do produto em tela cheia', 'Zoom suave no avatar'],
}

function presenterPhrase(settings: VideoSettings): string {
  if (settings.style === 'faceless' || settings.presenter === 'none') return 'Sem apresentador visível; foco no produto'
  if (settings.style === 'avatar')
    return settings.presenter === 'man' ? 'Avatar IA masculino adulto' : 'Avatar IA feminino adulto'
  return settings.presenter === 'man' ? 'Homem adulto' : 'Mulher adulta'
}

/** Splits `total` seconds into weighted integer parts (min 2s each) that sum exactly. */
export function distributeDuration(total: number, weights: number[]): number[] {
  const min = 2
  const sum = weights.reduce((a, b) => a + b, 0)
  const raw = weights.map((w) => Math.max(min, (w / sum) * total))
  const parts = raw.map((r) => Math.max(min, Math.floor(r)))
  let diff = total - parts.reduce((a, b) => a + b, 0)
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac)
  let k = 0
  while (diff > 0) {
    parts[order[k % order.length].i] += 1
    diff -= 1
    k += 1
  }
  while (diff < 0) {
    const idx = parts.indexOf(Math.max(...parts))
    if (parts[idx] <= min) break
    parts[idx] -= 1
    diff += 1
  }
  return parts
}

export function newSceneId() {
  return `scn_${Math.random().toString(36).slice(2, 10)}`
}

export function generateScenes(script: VideoScript, product: StudioProduct, settings: VideoSettings): VideoScene[] {
  const place = environmentLabel(settings)
  const who = presenterPhrase(settings)
  const motions = MOTION[settings.style]
  const selected = product.images.filter((i) => i.selected).map((i) => i.id)
  const benefitCount = Math.min(BENEFIT_SCENES_BY_DURATION[settings.durationSeconds] ?? 2, script.benefits.length)

  const blocks: { visual: string; narration: string; weight: number }[] = [
    { visual: `${who}. Ambiente: ${place}. Produto entra em quadro logo no primeiro segundo.`, narration: script.hook, weight: 1.2 },
    { visual: `Produto em destaque no ambiente ${place.toLowerCase()}, mostrado como nas fotos do anúncio.`, narration: script.intro, weight: 1.4 },
    ...script.benefits.slice(0, benefitCount).map((b) => ({
      visual: 'Close no detalhe do produto relacionado a este ponto do anúncio.',
      narration: b,
      weight: 1.3,
    })),
    { visual: script.development, narration: '', weight: 1.5 },
    { visual: 'Produto centralizado com espaço para o texto da chamada.', narration: script.cta, weight: 1 },
  ]

  const durations = distributeDuration(settings.durationSeconds, blocks.map((b) => b.weight))
  return blocks.map((block, index) => ({
    id: newSceneId(),
    durationSeconds: durations[index],
    visualDescription: block.visual,
    narration: block.narration,
    motion: motions[index % motions.length],
    referenceImageIds: selected.length ? [selected[index % selected.length]] : [],
  }))
}

export function totalDuration(scenes: VideoScene[]): number {
  return scenes.reduce((sum, s) => sum + (Number.isFinite(s.durationSeconds) ? s.durationSeconds : 0), 0)
}
