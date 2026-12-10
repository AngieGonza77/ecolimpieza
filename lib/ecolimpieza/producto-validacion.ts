import type { NewPresentation } from './mutations'

export type ProductoCampos = { nombre: string; minimo: string; imagenUrl: string }

type PresentacionEntrada = {
  tamano: string
  nombre: string
  equivalencia: string
  precio: string
  costo: string
}

export function numeroDeCampo(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

export function imagenUrlNormalizada(value: string): string | null {
  const texto = value.trim()
  return texto === '' ? null : texto
}

export function validarProducto(campos: ProductoCampos): string | null {
  if (campos.nombre.trim().length < 2 || campos.nombre.trim().length > 100) {
    return 'El nombre del producto debe tener entre 2 y 100 caracteres.'
  }
  const minimo = numeroDeCampo(campos.minimo)
  if (!Number.isFinite(minimo) || minimo < 0) return 'El stock mínimo debe ser 0 o más.'

  const imagen = imagenUrlNormalizada(campos.imagenUrl)
  if (imagen) {
    try {
      const url = new URL(imagen)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'La foto debe ser una URL http o https.'
    } catch {
      return 'Escribe una URL válida para la foto del producto.'
    }
  }
  return null
}

export function validarPresentaciones(drafts: PresentacionEntrada[]): NewPresentation[] | string {
  const resultado: NewPresentation[] = []
  for (const draft of drafts) {
    const equivalencia = numeroDeCampo(draft.equivalencia)
    const precio = numeroDeCampo(draft.precio)
    const costo = draft.costo.trim() === '' ? null : numeroDeCampo(draft.costo)
    if (draft.nombre.trim().length < 2) return 'Cada presentación necesita un nombre.'
    if (!Number.isFinite(equivalencia) || equivalencia <= 0) return 'La cantidad que descuenta debe ser mayor que cero.'
    if (!Number.isFinite(precio) || precio < 0) return 'El precio de venta debe ser un número válido.'
    if (costo !== null && (!Number.isFinite(costo) || costo < 0)) return 'El costo opcional debe ser un número válido.'
    resultado.push({
      nombre: draft.nombre.trim(),
      equivalencia_base: equivalencia,
      precio_venta: precio,
      costo_opcional: costo,
    })
  }
  return resultado
}
