import type { UnidadBase } from './types'

export const OTRA_PRESENTACION = 'otra'

export type TamanoOpcion = { value: string; label: string; nombre: string; equivalencia: number }

export const TAMANOS_POR_UNIDAD: Record<UnidadBase, TamanoOpcion[]> = {
  ml: [
    { value: '500', label: '500 ml', nombre: '500 ml', equivalencia: 500 },
    { value: '1000', label: '1 Litro', nombre: '1 Litro', equivalencia: 1000 },
    { value: '1500', label: '1.5 Litros', nombre: '1.5 Litros', equivalencia: 1500 },
    { value: '25000', label: '1 Galón (25 L)', nombre: '1 Galón (25 L)', equivalencia: 25000 },
  ],
  g: [
    { value: '500', label: '1 Libra', nombre: '1 Libra', equivalencia: 500 },
    { value: '1000', label: '1 Kilo', nombre: '1 Kilo', equivalencia: 1000 },
  ],
  unidad: [{ value: '1', label: 'Unidad', nombre: 'Unidad', equivalencia: 1 }],
}

export function tamanoPara(unidad: UnidadBase, nombre: string, equivalencia: number): string {
  const opcion = TAMANOS_POR_UNIDAD[unidad].find((item) => item.nombre === nombre && item.equivalencia === equivalencia)
  return opcion ? opcion.value : OTRA_PRESENTACION
}

export function opcionTamano(unidad: UnidadBase, value: string): TamanoOpcion | undefined {
  return TAMANOS_POR_UNIDAD[unidad].find((item) => item.value === value)
}
