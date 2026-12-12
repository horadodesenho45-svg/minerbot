import {
  Clapperboard,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  Radar,
  Search,
  Settings,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  soon?: boolean
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Mercado',
    items: [
      { title: 'Visão geral', href: '/', icon: LayoutDashboard },
      { title: 'Produtos mais vendidos', href: '/mais-vendidos', icon: Trophy },
      { title: 'Radar de oportunidades', href: '/radar', icon: Radar },
      { title: 'Explorar produtos', href: '/explorar', icon: Search },
      { title: 'Vídeos virais', href: '/videos-virais', icon: Clapperboard, soon: true },
    ],
  },
  {
    label: 'Criação',
    items: [
      { title: 'Estúdio IA', href: '/estudio', icon: Sparkles, soon: true },
      { title: 'Meus projetos', href: '/projetos', icon: FolderKanban, soon: true },
      { title: 'Favoritos', href: '/favoritos', icon: Star },
    ],
  },
  {
    label: 'Conta',
    items: [
      { title: 'Planos e créditos', href: '/planos', icon: CreditCard, soon: true },
      { title: 'Configurações', href: '/configuracoes', icon: Settings, soon: true },
    ],
  },
]
