import type { VideoGenerationRequest, VideoProject, VideoProvider } from './types'

export interface ProviderDescriptor {
  id: string
  displayName: string
  /** Planned vendors are listed for the UI but have no adapter yet. */
  planned: boolean
}

/**
 * Vendors considered for the generation stage. Higgsfield is the preferred
 * engine; its adapter will be written against the official API docs once an
 * account and credentials exist. No endpoints or parameters are assumed here.
 */
export const PROVIDER_CATALOG: ProviderDescriptor[] = [
  { id: 'higgsfield', displayName: 'Higgsfield', planned: true },
]

const adapters = new Map<string, VideoProvider>()

export function registerVideoProvider(provider: VideoProvider) {
  adapters.set(provider.id, provider)
}

/** Returns the connected provider, or null while none is configured. */
export function getActiveVideoProvider(): VideoProvider | null {
  for (const provider of adapters.values()) {
    if (provider.getConnection().status === 'connected') return provider
  }
  return null
}

export const PROVIDER_NOT_CONNECTED_MESSAGE =
  'O provedor de vídeo ainda não está conectado. Seu projeto está pronto e salvo; a geração será liberada quando a integração com o Higgsfield for configurada.'

export interface RequestValidation {
  ok: boolean
  issues: string[]
}

export function validateProjectForGeneration(project: VideoProject): RequestValidation {
  const issues: string[] = []
  if (!project.product) issues.push('Selecione ou cadastre um produto.')
  else {
    if (!project.product.images.some((i) => i.selected)) issues.push('Selecione ao menos uma imagem de referência.')
    if (!project.product.imageRightsConfirmed)
      issues.push('Confirme que você tem direito de uso comercial das imagens de referência.')
  }
  if (project.scenes.length === 0) issues.push('Adicione ao menos uma cena ao storyboard.')
  if (project.scenes.some((s) => !s.visualDescription.trim()))
    issues.push('Todas as cenas precisam de uma descrição visual.')
  return { ok: issues.length === 0, issues }
}

export function buildGenerationRequest(project: VideoProject): VideoGenerationRequest | null {
  if (!project.product) return null
  const imageById = new Map(project.product.images.map((i) => [i.id, i]))
  const scenes = project.scenes.map((scene, index) => ({
    order: index + 1,
    durationSeconds: scene.durationSeconds,
    visualDescription: scene.visualDescription,
    narration: project.settings.narration ? scene.narration : '',
    motion: scene.motion,
    referenceImageUrls: scene.referenceImageIds
      .map((id) => imageById.get(id))
      .filter((img) => img?.selected)
      .map((img) => img!.url),
  }))
  return {
    projectId: project.id,
    settings: project.settings,
    product: {
      name: project.product.name,
      description: project.product.description,
      price: project.product.price,
    },
    scenes,
    totalDurationSeconds: scenes.reduce((sum, s) => sum + s.durationSeconds, 0),
  }
}
