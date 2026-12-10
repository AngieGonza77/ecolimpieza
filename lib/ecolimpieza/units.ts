import type { UnidadBase } from './types'

const ML_PER_GALON = 25000
const ML_PER_LITRO = 1000
const G_PER_KILO = 1000
const G_PER_LIBRA = 500

export type UnitOption = { label: string; factor: number }
export type EquivalenceShortcut = { label: string; value: number }
export type StockStatus = 'ok' | 'bajo' | 'agotado'

const UNIT_OPTIONS: Record<UnidadBase, UnitOption[]> = {
  ml: [
    { label: 'Galón (25 L)', factor: ML_PER_GALON },
    { label: 'Litro', factor: ML_PER_LITRO },
    { label: 'Mililitro (ml)', factor: 1 },
  ],
  g: [
    { label: 'Kilo', factor: G_PER_KILO },
    { label: 'Libra', factor: G_PER_LIBRA },
    { label: 'Gramo (g)', factor: 1 },
  ],
  unidad: [{ label: 'Unidad', factor: 1 }],
}

const EQUIVALENCE_SHORTCUTS: Record<UnidadBase, EquivalenceShortcut[]> = {
  ml: [
    { label: '500 ml', value: 500 },
    { label: '1 Litro', value: ML_PER_LITRO },
    { label: '1 Galón (25 L)', value: ML_PER_GALON },
  ],
  g: [
    { label: '1 Libra', value: G_PER_LIBRA },
    { label: '1 Kilo', value: G_PER_KILO },
  ],
  unidad: [{ label: '1 Unidad', value: 1 }],
}

const BASE_LABEL: Record<UnidadBase, string> = { ml: 'ml', g: 'g', unidad: 'unidades' }
const STOCK_LABEL: Record<StockStatus, string> = { ok: 'En stock', bajo: 'Stock bajo', agotado: 'Agotado' }

const quantityFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
const currencyFormat = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

export function toUnidad(value: string): UnidadBase {
  return value === 'ml' || value === 'g' ? value : 'unidad'
}

export function unitOptionsFor(unidad: UnidadBase): UnitOption[] {
  return UNIT_OPTIONS[unidad]
}

export function equivalenceShortcutsFor(unidad: UnidadBase): EquivalenceShortcut[] {
  return EQUIVALENCE_SHORTCUTS[unidad]
}

export function baseLabel(unidad: UnidadBase): string {
  return BASE_LABEL[unidad]
}

export function stockStatusLabel(status: StockStatus): string {
  return STOCK_LABEL[status]
}

export function stockStatus(product: { stock_actual: number; stock_minimo: number }): StockStatus {
  if (product.stock_actual <= 0) return 'agotado'
  if (product.stock_actual <= product.stock_minimo) return 'bajo'
  return 'ok'
}

export function formatQuantity(value: number): string {
  return quantityFormat.format(value)
}

export function formatCurrency(value: number): string {
  return currencyFormat.format(value)
}

export function formatStock(stock: number, unidad: UnidadBase): string {
  if (unidad === 'ml') {
    return `${formatQuantity(stock / ML_PER_GALON)} gal · ${formatQuantity(stock / ML_PER_LITRO)} L · ${formatQuantity(stock)} ml`
  }
  if (unidad === 'g') {
    return `${formatQuantity(stock / G_PER_KILO)} kg · ${formatQuantity(stock)} g`
  }
  return `${formatQuantity(stock)} unidades`
}
