import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export function StudioShortcut() {
  return (
    <Link
      href="/estudio"
      className="group flex flex-col gap-4 rounded-xl border border-primary/25 bg-accent/50 p-4 transition-colors hover:border-primary/50 focus-visible:border-primary focus-visible:outline-none"
    >
      <div className="flex items-center justify-between">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <Badge variant="outline" className="uppercase tracking-wide text-muted-foreground">
          Em breve
        </Badge>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Estúdio IA</span>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Roteiros, ganchos e vídeos para os produtos do ranking, a partir das métricas do catálogo.
        </p>
      </div>
      <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
        Abrir estúdio
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}
