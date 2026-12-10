import { createClient } from '@/lib/supabase/client'

export const COMPROBANTES_BUCKET = 'comprobantes'
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

export type CarpetaComprobante = 'productos' | 'gastos'

function extensionDe(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName
  return file.type.split('/')[1] ?? 'jpg'
}

export async function subirComprobante(file: File, carpeta: CarpetaComprobante): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.')
  if (file.size > MAX_IMAGE_BYTES) throw new Error('La imagen supera 8 MB. Intenta con una foto más liviana.')

  const supabase = createClient()
  const path = `${carpeta}/${crypto.randomUUID()}.${extensionDe(file)}`
  const { error } = await supabase.storage.from(COMPROBANTES_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw new Error('No se pudo subir la imagen. Intenta de nuevo.')

  return supabase.storage.from(COMPROBANTES_BUCKET).getPublicUrl(path).data.publicUrl
}
