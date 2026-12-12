import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'

export function ComingSoon({
  title,
  description,
  icon: Icon,
  planned,
  children,
}: {
  title: string
  description: string
  icon: LucideIcon
  planned: string[]
  children?: React.ReactNode
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      {children}
      <section className="flex flex-col items-start gap-5 rounded-xl border border-dashed border-border bg-card p-6 md:p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <Badge variant="outline" className="uppercase tracking-wide text-muted-foreground">
            Em breve
          </Badge>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-medium text-foreground">Funcionalidade em desenvolvimento</h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Esta área ainda não executa operações. Nenhum processamento, cobrança ou geração é
            simulado nesta etapa do protótipo.
          </p>
        </div>
        <ul className="grid w-full gap-2 sm:grid-cols-2">
          {planned.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-lg border border-border bg-background/50 px-3 py-2 text-sm text-muted-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/explorar" />}>
          <ArrowLeft aria-hidden="true" />
          Voltar para Explorar produtos
        </Button>
      </section>
    </>
  )
}
