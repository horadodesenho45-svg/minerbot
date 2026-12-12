import type { Metadata } from 'next'
import { Settings } from 'lucide-react'
import { ComingSoon } from '@/components/coming-soon'

export const metadata: Metadata = { title: 'Configurações' }

export default function SettingsPage() {
  return (
    <ComingSoon
      title="Configurações"
      icon={Settings}
      description="Preferências da conta, conexão com o TikTok e notificações."
      planned={['Perfil e conta', 'Conexão TikTok Shop', 'Alertas de oportunidades', 'Preferências de idioma']}
    />
  )
}
