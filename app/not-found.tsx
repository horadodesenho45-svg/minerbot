import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold text-foreground">Página não encontrada</h1>
      <p className="text-sm text-muted-foreground">O produto ou página que você procura não existe no catálogo.</p>
      <Button size="sm" nativeButton={false} render={<Link href="/explorar" />}>
        Explorar produtos
      </Button>
    </div>
  )
}
