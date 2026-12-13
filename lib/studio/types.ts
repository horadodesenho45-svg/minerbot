/**
 * Provider-agnostic domain model for the Garimpo Studio.
 * Nothing here knows about a specific video vendor: providers implement
 * `VideoProvider` and receive a `VideoGenerationRequest` built from a project.
 */

export type VideoStyle =
  | 'ugc'
  | 'review'
  | 'demo'
  | 'cinematic'
  | 'unboxing'
  | 'faceless'
  | 'avatar'

export type VideoDuration = 15 | 30 | 45 | 60
export type AspectRatio = '9:16'
export type VideoLanguage = 'pt-BR'
export type Presenter = 'man' | 'woman' | 'none'
export type Environment = 'bedroom' | 'living-room' | 'kitchen' | 'studio' | 'outdoor' | 'custom'
export type Tone = 'natural' | 'persuasive' | 'informative' | 'casual' | 'pro-review'

export interface VideoSettings {
  style: VideoStyle
  durationSeconds: VideoDuration
  aspectRatio: AspectRatio
  language: VideoLanguage
  presenter: Presenter
  environment: Environment
  /** Free text used when `environment` is 'custom'. */
  customEnvironment: string
  tone: Tone
  /** Preferences stored for the future generation; not processed yet. */
  narration: boolean
  autoSubtitles: boolean
  backgroundMusic: boolean
}

export interface ReferenceImage {
  id: string
  /** Remote URL (catalog) or a downscaled data URL (manual upload). */
  url: string
  origin: 'catalog' | 'upload' | 'url'
  selected: boolean
}

export interface StudioProduct {
  source: 'catalog' | 'manual'
  /** Catalog product ID; null for manual products. */
  catalogId: string | null
  name: string
  description: string | null
  price: number | null
  commissionPct: number | null
  scoreValue: number | null
  scoreLabel: string | null
  categoryLabel: string | null
  images: ReferenceImage[]
  /**
   * Explicit confirmation that the user holds the rights to use the images
   * commercially. Required before any future generation request.
   */
  imageRightsConfirmed: boolean
}

/** Generator that produced a script. "gemini" also covers legacy AI scripts saved before Groq was tracked. */
export type ScriptSource = 'template' | 'gemini' | 'groq'
export type ScriptOrigin = ScriptSource | 'edited'

export interface VideoScript {
  hook: string
  intro: string
  /** Only benefits stated in the listing; empty when none were found. */
  benefits: string[]
  development: string
  cta: string
  /** Current state so the UI can label it honestly. */
  origin: ScriptOrigin
  /** Generator that produced the base text; absent in older projects (template). */
  source?: ScriptSource
  /** Model that generated an AI script; absent in templates and in AI scripts saved before provider tracking. */
  model?: string
  templateVariant: number
}

export interface VideoScene {
  id: string
  durationSeconds: number
  visualDescription: string
  narration: string
  motion: string
  /** IDs from `StudioProduct.images`. */
  referenceImageIds: string[]
}

export type HistoryAction = 'created' | 'saved' | 'renamed' | 'duplicated' | 'script' | 'storyboard'

export interface ProjectHistoryEntry {
  at: string
  action: HistoryAction
}

export interface VideoProject {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  product: StudioProduct | null
  settings: VideoSettings
  script: VideoScript | null
  scenes: VideoScene[]
  history: ProjectHistoryEntry[]
  schemaVersion: 1
}

/* ---------- Generation contracts (vendor-neutral) ---------- */

export interface ProviderAsset {
  /** Provider-side identifier returned after an upload. */
  assetId: string
  sourceImageId: string
}

export interface VideoGenerationRequest {
  projectId: string
  settings: VideoSettings
  product: {
    name: string
    description: string | null
    price: number | null
  }
  scenes: {
    order: number
    durationSeconds: number
    visualDescription: string
    narration: string
    motion: string
    referenceImageUrls: string[]
  }[]
  totalDurationSeconds: number
}

export type VideoJobStatus = 'queued' | 'processing' | 'succeeded' | 'failed' | 'canceled'

export interface VideoGenerationJob {
  jobId: string
  providerId: string
  projectId: string
  status: VideoJobStatus
  /** 0–1 when the provider reports progress; null otherwise. */
  progress: number | null
  createdAt: string
  updatedAt: string
  error: string | null
}

export interface VideoGenerationResult {
  jobId: string
  providerId: string
  videoUrl: string
  thumbnailUrl: string | null
  durationSeconds: number
  aspectRatio: AspectRatio
  expiresAt: string | null
}

export type ProviderConnection =
  | { status: 'connected' }
  | { status: 'not_connected'; reason: string }

/**
 * Contract a video vendor adapter must implement. Each method maps to a
 * pipeline stage: upload references → request generation → poll → fetch
 * result. Storage/export of the final file happens outside the provider.
 */
export interface VideoProvider {
  readonly id: string
  readonly displayName: string
  getConnection(): ProviderConnection
  uploadReferenceImages(images: ReferenceImage[]): Promise<ProviderAsset[]>
  requestGeneration(request: VideoGenerationRequest, assets: ProviderAsset[]): Promise<VideoGenerationJob>
  getJob(jobId: string): Promise<VideoGenerationJob>
  getResult(jobId: string): Promise<VideoGenerationResult>
  cancelJob(jobId: string): Promise<void>
}
