import Form from 'next/form'
import { Database, Search } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { formatDate } from '@/lib/format'

export function Topbar({ source, dataEnd }: { source: string; dataEnd: string }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <Form action="/explorar" className="relative w-full max-w-md" role="search">
        <label htmlFor="global-search" className="sr-only">
          Pesquisar produtos
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="global-search"
          name="q"
          type="search"
          placeholder="Pesquisar produtos no catálogo…"
          className="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      </Form>
      <div className="ml-auto hidden items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground lg:flex">
        <Database className="size-3.5 text-primary" aria-hidden="true" />
        <span>
          Estimativas {source} · dados até{' '}
          <span className="text-foreground tabular">{formatDate(dataEnd)}</span>
        </span>
      </div>
    </header>
  )
}
