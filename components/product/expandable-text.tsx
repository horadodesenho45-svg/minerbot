'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function ExpandableText({ text, collapsedLines = 10 }: { text: string; collapsedLines?: number }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = text.split('\n').length > collapsedLines || text.length > 700
  return (
    <div className="flex flex-col gap-2">
      <p
        className={cn(
          'text-sm leading-relaxed whitespace-pre-line text-muted-foreground',
          isLong && !expanded && 'line-clamp-[10]',
        )}
      >
        {text}
      </p>
      {isLong && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
          {expanded ? 'Mostrar menos' : 'Ler descrição completa'}
          <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
