import type { Metadata } from 'next'
import { CreditCard } from 'lucide-react'
import { ComingSoon } from '@/components/coming-soon'

export const metadata: Metadata = { title: 'Planos e créditos' }

export default function PlansPage() {
  return (
    <ComingSoon
      title="Planos e créditos"
      icon={CreditCard}
      description="Gerencie sua assinatura e os créditos usados nas gerações de IA."
      planned={['Planos mensais', 'Saldo de créditos', 'Histórico de consumo', 'Faturas']}
    />
  )
}
