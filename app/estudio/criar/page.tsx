import type { Metadata } from 'next'
import { StudioEditor } from '@/components/studio/editor/studio-editor'
import { STYLE_OPTIONS } from '@/lib/studio/options'
import { loadStudioCatalog } from '@/lib/studio/load-catalog'
import type { VideoStyle } from '@/lib/studio/types'

export const metadata: Metadata = { title: 'Criar vídeo · Estúdio IA' }

type Params = Record<string, string | string[] | undefined>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null

export default async function CreatePage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams
  const catalog = await loadStudioCatalog()
  const style = first(sp.estilo)
  const projectId = first(sp.projeto)

  return (
    <StudioEditor
      key={projectId ?? `${first(sp.produto)}-${style}-${first(sp.manual)}`}
      catalog={catalog}
      params={{
        projectId,
        productId: first(sp.produto),
        style: STYLE_OPTIONS.some((s) => s.value === style) ? (style as VideoStyle) : null,
        manual: first(sp.manual) === '1',
      }}
    />
  )
}
