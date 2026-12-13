/**
 * Evidence-based validation of AI-written scripts. Every spoken field is
 * checked against the product data (name, category, price and listing
 * description): numbers, prices, commercial conditions, performance and
 * health attributes must have support in that data, and every declared
 * claim must quote evidence that exists there. Pure module, no network.
 */

export type ScriptField = 'hook' | 'intro' | 'development' | 'cta' | 'benefits' | 'claims'

export type IssueRule =
  | 'number'
  | 'price'
  | 'commercial'
  | 'experience'
  | 'testimonial'
  | 'exaggeration'
  | 'health'
  | 'attribute'
  | 'unsupported_claim'
  | 'evidence'

export interface ValidationIssue {
  field: ScriptField
  rule: IssueRule
  excerpt: string
  message: string
}

export interface ProductEvidence {
  name: string
  description: string | null
  price: number | null
  categoryLabel: string | null
}

export interface DeclaredClaim {
  field: string
  text: string
  evidence: string
}

export interface ScriptDraft {
  hook: string
  intro: string
  benefits: string[]
  development: string
  cta: string
  claims: DeclaredClaim[]
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9%$,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOPWORDS = new Set(
  'para pela pelo pelos pelas como mais muito muita muitos muitas sobre entre quando onde aqui agora esse essa esses essas este esta estes estas isso isto aquele aquela voce voces seu sua seus suas nosso nossa dele dela eles elas mesmo mesma tudo todo toda todos todas cada qualquer outro outra outros outras ainda tambem apenas porque pois entao bem sempre nunca depois antes desde durante ate sem com uma umas uns pra pro dia dias vez vezes coisa coisas olha olhe veja vejam ver vem vai vou fica ficar deixa deixar fazer faz feito tem ter sao ser estar esta estao foi pode podem produto produtos link video'
    .split(' '),
)

function stem(word: string) {
  return word.slice(0, Math.max(4, word.length - 3))
}

function contentWords(normalized: string): string[] {
  return (normalized.match(/[a-z]{4,}/g) ?? []).filter((w) => !STOPWORDS.has(w))
}

interface Corpus {
  text: string
  descriptionText: string
  numbers: Set<string>
  price: number | null
}

function canonicalNumber(raw: string) {
  const unified = raw.replace(',', '.')
  const value = Number(unified)
  return Number.isFinite(value) ? String(value) : raw
}

export function buildCorpus(product: ProductEvidence): Corpus {
  const text = normalizeText([product.name, product.categoryLabel ?? '', product.description ?? ''].join(' '))
  const numbers = new Set((text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(canonicalNumber))
  if (product.price !== null) {
    numbers.add(canonicalNumber(product.price.toFixed(2)))
    numbers.add(String(Math.floor(product.price)))
    numbers.add(String(Math.round(product.price)))
  }
  return { text, descriptionText: normalizeText(product.description ?? ''), numbers, price: product.price }
}

function supportedByCorpus(matched: string, corpus: Corpus) {
  const words = contentWords(matched)
  const probes = words.length ? words : [matched.trim()]
  return probes.every((w) => corpus.text.includes(words.length ? stem(w) : w))
}

interface RiskRule {
  rule: IssueRule
  pattern: RegExp
  /** When true the expression is never acceptable, even if it appears in the listing. */
  always?: boolean
  message: string
}

const RISK_RULES: RiskRule[] = [
  {
    rule: 'experience',
    always: true,
    pattern:
      /\b(comprei|testei|usei|to usando|tou usando|estou usando|venho usando|uso (ele|ela|isso|todo|toda|ha|faz|sempre|diariamente)|amei|me salvou|mudou (a )?minha|na minha casa|aqui em casa|minha experiencia|eu recomendo|recomendo|meu favorito|minha favorita|apaixonad[ao])\b/g,
    message: 'Experiência pessoal ou recomendação em primeira pessoa não comprovada.',
  },
  {
    rule: 'testimonial',
    pattern:
      /\b(clientes?|avaliac\w*|avaliad\w*|estrelas|todo mundo (ama|esta|ta|quer|comprando)|mais vendid\w*|sucesso de vendas|viraliz\w*|depoiment\w*|aprovad\w*|queridinh\w*|esgot\w*)\b/g,
    message: 'Prova social ou depoimento que não aparece nos dados do produto.',
  },
  {
    rule: 'exaggeration',
    pattern:
      /\b(garant\w*|100 ?%|o melhor|a melhor|melhor (do|da|que)|perfeit\w*|milagr\w*|revoluc\w*|nunca mais|resultado imediato|definitiv\w*|insuperav\w*|imbativ\w*|o unico|a unica|mais barat\w*|menor preco|profissional)\b/g,
    message: 'Exagero ou promessa de desempenho sem respaldo nos dados.',
  },
  {
    rule: 'commercial',
    pattern:
      /\b(frete|desconto\w*|cupo\w*|brinde\w*|parcel\w*|sem juros|promoc\w*|oferta\w*|estoque|ultimas unidades|acaband\w*|so hoje|por tempo limitado|corre|corra|aproveit\w* (agora|ja)|black friday|liquidac\w*|preco (baixo|especial|imperdivel)|off|entrega (rapida|gratis|imediata|expressa)|cashback)\b/g,
    message: 'Condição comercial ou urgência não informada nos dados.',
  },
  {
    rule: 'health',
    pattern:
      /\b(emagrec\w*|cura|curar|saudav\w*|saude|sem gordura|menos gordura|anvisa|dermatolog\w*|hipoalergen\w*|antibacter\w*|medic\w*)\b/g,
    message: 'Alegação de saúde sem respaldo nos dados.',
  },
  {
    rule: 'attribute',
    pattern:
      /\b(rapid\w*|potent\w*|econom\w*|silencios\w*|resistent\w*|durav\w*|facil de limpar|crocant\w*|sem oleo|eficien\w*|alta qualidade|premium|turbo|inquebrav\w*|a prova d\w*|compact\w*|portat\w*|bivolt|gasta menos)\b/g,
    message: 'Característica de desempenho que não aparece nos dados do produto.',
  },
]

/** Clauses that attribute a feature to the product; the words that follow must exist in the data. */
const ATTRIBUTION = /\b(possui|vem com|conta com|acompanha|inclui|equipad[ao] com|feit[ao] de|fabricad[ao] (?:em|de|com)|material|capacidade(?: de)?|tecnologia|recursos?)\b((?: [a-z0-9%,]+){1,4})/g

function excerptAround(normalized: string, index: number, length: number) {
  return normalized.slice(Math.max(0, index - 25), Math.min(normalized.length, index + length + 25)).trim()
}

function checkText(field: ScriptField, raw: string, corpus: Corpus, issues: ValidationIssue[]) {
  const text = normalizeText(raw)

  for (const risk of RISK_RULES) {
    for (const match of text.matchAll(risk.pattern)) {
      if (!risk.always && supportedByCorpus(match[0], corpus)) continue
      issues.push({ field, rule: risk.rule, excerpt: excerptAround(text, match.index ?? 0, match[0].length), message: risk.message })
    }
  }

  for (const match of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    const number = match[0].replace(/,$/, '')
    if (corpus.numbers.has(canonicalNumber(number))) continue
    issues.push({ field, rule: 'number', excerpt: excerptAround(text, match.index ?? 0, number.length), message: `O número "${number}" não aparece nos dados do produto.` })
  }

  const mentionsPrice = /(r\$|\breais\b)/.test(text)
  if (mentionsPrice && corpus.price === null) {
    issues.push({ field, rule: 'price', excerpt: excerptAround(text, text.search(/r\$|reais/), 8), message: 'Preço citado, mas o produto não tem preço informado.' })
  } else if (mentionsPrice && !text.includes('pode mudar')) {
    issues.push({ field, rule: 'price', excerpt: excerptAround(text, text.search(/r\$|reais/), 8), message: 'O preço deve vir acompanhado de "(pode mudar)".' })
  }

  for (const match of text.matchAll(ATTRIBUTION)) {
    const words = contentWords(match[2]).slice(0, 2)
    if (words.length === 0 || words.some((w) => corpus.text.includes(stem(w)))) continue
    issues.push({ field, rule: 'unsupported_claim', excerpt: excerptAround(text, match.index ?? 0, match[0].length), message: 'Característica atribuída ao produto sem evidência nos dados.' })
  }
}

function groundedRatio(normalized: string, source: string) {
  const words = contentWords(normalized)
  if (words.length === 0) return 0
  return words.filter((w) => source.includes(stem(w))).length / words.length
}

/** A benefit is kept only when most of its meaningful words appear in the listing description. */
export function isGroundedBenefit(benefit: string, description: string | null): boolean {
  if (!description) return false
  return groundedRatio(normalizeText(benefit), normalizeText(description)) >= 0.6
}

// Models often quote evidence together with the field label used in the prompt ("Nome: ...").
const PROMPT_LABEL = /^(nome|categoria|descricao( do anuncio)?|preco( no anuncio)?|titulo) /

export function stripPromptLabel(normalizedEvidence: string): string {
  return normalizedEvidence.replace(PROMPT_LABEL, '')
}

export function validateScriptDraft(draft: ScriptDraft, product: ProductEvidence): ValidationIssue[] {
  const corpus = buildCorpus(product)
  const issues: ValidationIssue[] = []

  for (const field of ['hook', 'intro', 'development', 'cta'] as const) checkText(field, draft[field], corpus, issues)

  for (const benefit of draft.benefits) {
    checkText('benefits', benefit, corpus, issues)
    if (!isGroundedBenefit(benefit, product.description)) {
      issues.push({ field: 'benefits', rule: 'unsupported_claim', excerpt: benefit.slice(0, 120), message: 'Benefício que não está na descrição do anúncio.' })
    }
  }

  for (const claim of draft.claims) {
    const evidence = stripPromptLabel(normalizeText(claim.evidence))
    const evidenceFound = evidence.length >= 3 && (corpus.text.includes(evidence) || groundedRatio(evidence, corpus.text) >= 0.9)
    if (!evidenceFound) {
      issues.push({ field: 'claims', rule: 'evidence', excerpt: claim.evidence.slice(0, 120), message: 'A evidência citada não existe nos dados do produto.' })
      continue
    }
    if (groundedRatio(normalizeText(claim.text), corpus.text) < 0.5) {
      issues.push({ field: 'claims', rule: 'unsupported_claim', excerpt: claim.text.slice(0, 120), message: 'Afirmação que vai além da evidência citada.' })
    }
  }

  const seen = new Set<string>()
  return issues.filter((issue) => {
    const key = `${issue.field}|${issue.rule}|${issue.excerpt}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
