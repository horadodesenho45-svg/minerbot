// Run with: node --test lib/studio/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// App code uses extensionless relative imports (bundler style); map them to .ts for Node.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context)
      throw error
    }
  },
})

const { distributeDuration, extractListedBenefits, generateScenes, generateScript, totalDuration } = await import(
  './script-generator.ts'
)
const { DEFAULT_SETTINGS } = await import('./options.ts')
const { buildGenerationRequest, getActiveVideoProvider, validateProjectForGeneration } = await import('./providers.ts')

const product = {
  source: 'catalog',
  catalogId: '1',
  name: 'Fritadeira Air Fryer Oven Digital WAP WAOD4 11L 11 Funções Preto',
  description:
    'Fritadeira Elétrica Air Fryer Oven WAP WAOD4 11L.\n• Painel digital touch com 11 funções pré-programadas.\n• Porta com visor e luz interna para acompanhar o cozimento.\nCompre já http://exemplo.com',
  price: 570.24,
  commissionPct: 3,
  scoreValue: 59,
  scoreLabel: 'Potencial moderado',
  categoryLabel: 'Eletrodomésticos',
  images: [
    { id: 'img_0', url: 'https://a/0.webp', origin: 'catalog', selected: true },
    { id: 'img_1', url: 'https://a/1.webp', origin: 'catalog', selected: false },
  ],
  imageRightsConfirmed: false,
}

test('benefits come verbatim from the description and skip links', () => {
  const benefits = extractListedBenefits(product.description)
  assert.ok(benefits.length >= 2)
  for (const b of benefits) assert.ok(product.description.includes(b), `"${b}" not in description`)
  assert.ok(!benefits.some((b) => b.includes('http')))
})

test('no description yields no benefits (nothing invented)', () => {
  assert.deepEqual(extractListedBenefits(null), [])
  const script = generateScript({ ...product, description: null }, DEFAULT_SETTINGS)
  assert.deepEqual(script.benefits, [])
})

test('script never mentions discounts or testimonials', () => {
  for (const tone of ['natural', 'persuasive', 'informative', 'casual', 'pro-review']) {
    for (let v = 0; v < 3; v++) {
      const s = generateScript(product, { ...DEFAULT_SETTINGS, tone }, v)
      const text = [s.hook, s.intro, s.development, s.cta].join(' ').toLowerCase()
      assert.ok(!/desconto|promoç|eu testei|eu uso|melhor do mundo|garantid/.test(text), text)
    }
  }
})

test('variants change the hook', () => {
  const a = generateScript(product, DEFAULT_SETTINGS, 0)
  const b = generateScript(product, DEFAULT_SETTINGS, 1)
  assert.notEqual(a.hook, b.hook)
  assert.equal(a.origin, 'template')
})

test('durations sum exactly to the target', () => {
  for (const total of [15, 30, 45, 60]) {
    assert.equal(distributeDuration(total, [1.2, 1.4, 1.3, 1.5, 1]).reduce((a, b) => a + b, 0), total)
  }
})

test('scenes fill the chosen duration and use selected images only', () => {
  for (const durationSeconds of [15, 30, 45, 60]) {
    const settings = { ...DEFAULT_SETTINGS, durationSeconds }
    const scenes = generateScenes(generateScript(product, settings), product, settings)
    assert.equal(totalDuration(scenes), durationSeconds)
    for (const s of scenes) assert.deepEqual(s.referenceImageIds, ['img_0'])
  }
})

test('no provider is connected and validation requires image rights', () => {
  assert.equal(getActiveVideoProvider(), null)
  const settings = DEFAULT_SETTINGS
  const project = {
    id: 'p',
    name: 'x',
    createdAt: '',
    updatedAt: '',
    product,
    settings,
    script: null,
    scenes: generateScenes(generateScript(product, settings), product, settings),
    history: [],
    schemaVersion: 1,
  }
  const v = validateProjectForGeneration(project)
  assert.equal(v.ok, false)
  assert.ok(v.issues.some((i) => i.includes('direito de uso')))
  assert.ok(validateProjectForGeneration({ ...project, product: { ...product, imageRightsConfirmed: true } }).ok)
  const req = buildGenerationRequest(project)
  assert.equal(req.totalDurationSeconds, 30)
  assert.deepEqual(req.scenes[0].referenceImageUrls, ['https://a/0.webp'])
})

test('benefits skip store boilerplate and strip emoji', () => {
  const benefits = extractListedBenefits(
    '\u2764\uFE0F Bem-vindo à Top Music.Audio \u2764\uFE0F\nDesejamos que você tenha um ótimo humor todos os dias!\nSomos uma loja responsável e estamos dispostos a oferecer o melhor atendimento.\nVerificamos cuidadosamente e embalamos bem os produtos antes do envio.\nCaracterísticas Principais do Produto:\n\uD83C\uDFA7 Bluetooth 5.4 com conexão estável e baixa latência.\nDisplay LED mostra o nível de bateria do estojo.',
  )
  assert.deepEqual(benefits, [
    'Bluetooth 5.4 com conexão estável e baixa latência.',
    'Display LED mostra o nível de bateria do estojo.',
  ])
})
