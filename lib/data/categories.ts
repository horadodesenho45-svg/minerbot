const CATEGORY_LABELS: Record<string, string> = {
  'Household Appliances': 'Eletrodomésticos',
  'Beauty and Personal Care': 'Beleza e cuidados pessoais',
  'Phones and Electronics': 'Celulares e eletrônicos',
  'Womenswear and Underwear': 'Moda feminina e íntima',
  'Menswear and Underwear': 'Moda masculina e íntima',
  'Sports and Outdoor': 'Esportes e ar livre',
  'Home Supplies': 'Utilidades domésticas',
  Shoes: 'Calçados',
}

export function translateCategory(category: string | null | undefined): string {
  if (!category) return 'Não disponível'
  return CATEGORY_LABELS[category] ?? category
}
