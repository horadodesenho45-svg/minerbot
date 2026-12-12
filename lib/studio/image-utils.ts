const MAX_FILE_BYTES = 15 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Downscales an uploaded image to a JPEG data URL so it fits in browser
 * storage. Throws a user-facing message on invalid input.
 */
export async function fileToReferenceDataUrl(file: File, maxSide = 768): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Use imagens JPG, PNG ou WebP.')
  if (file.size > MAX_FILE_BYTES) throw new Error('Cada imagem deve ter no máximo 15 MB.')

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Não foi possível processar a imagem.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}

export function parseImageUrl(input: string): string | null {
  try {
    const url = new URL(input.trim())
    return url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

export function newImageId() {
  return `img_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}
