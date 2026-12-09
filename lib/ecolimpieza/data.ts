import { createClient } from '@/lib/supabase/client'
import type { Gasto, MovimientoInventario, Presentacion, Producto, Venta } from './types'

export const HOME_KEY = 'ecolimpieza:home'
export const INVENTORY_KEY = 'ecolimpieza:inventory'

const VENTA_COLUMNS = 'id,numero_venta,total,created_at'
const GASTO_COLUMNS = 'id,concepto,valor,created_at'
const PRODUCTO_COLUMNS = 'id,nombre,categoria,es_granel,unidad_base,stock_actual,stock_minimo,activo'
const PRESENTACION_COLUMNS = 'id,producto_id,nombre,equivalencia_base,precio_venta,costo_opcional,activo'
const MOVIMIENTO_COLUMNS = 'id,producto_id,tipo,cantidad_base,nota,created_at'

export type ProductoResumen = Pick<Producto, 'id' | 'nombre' | 'unidad_base' | 'stock_actual' | 'stock_minimo' | 'activo'>

export type HomeData = {
  ventasHoy: Venta[]
  gastosHoy: Gasto[]
  aperturaCaja: number | null
  productos: ProductoResumen[]
  ultimasVentas: Venta[]
  ultimosGastos: Gasto[]
}

export type InventoryData = {
  productos: Producto[]
  presentaciones: Presentacion[]
  movimientos: MovimientoInventario[]
}

type QueryResult<T> = { data: T[] | null; error: { message: string } | null }

function rowsOf<T>(result: QueryResult<T>): T[] {
  if (result.error) throw new Error(result.error.message)
  return result.data ?? []
}

function startOfToday(): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today.toISOString()
}

export async function fetchHomeData(): Promise<HomeData> {
  const supabase = createClient()
  const since = startOfToday()

  const [ventasHoy, gastosHoy, cajaAbierta, productos, ultimasVentas, ultimosGastos] = await Promise.all([
    supabase.from('ventas').select(VENTA_COLUMNS).gte('created_at', since),
    supabase.from('gastos').select(GASTO_COLUMNS).gte('created_at', since),
    supabase.from('caja_sesiones').select('monto_apertura').eq('estado', 'abierta').order('created_at', { ascending: false }).limit(1),
    supabase.from('productos').select('id,nombre,unidad_base,stock_actual,stock_minimo,activo').eq('activo', true),
    supabase.from('ventas').select(VENTA_COLUMNS).order('created_at', { ascending: false }).limit(5),
    supabase.from('gastos').select(GASTO_COLUMNS).order('created_at', { ascending: false }).limit(5),
  ])

  const apertura = rowsOf<{ monto_apertura: number }>(cajaAbierta)[0]
  return {
    ventasHoy: rowsOf<Venta>(ventasHoy),
    gastosHoy: rowsOf<Gasto>(gastosHoy),
    aperturaCaja: apertura ? apertura.monto_apertura : null,
    productos: rowsOf<ProductoResumen>(productos),
    ultimasVentas: rowsOf<Venta>(ultimasVentas),
    ultimosGastos: rowsOf<Gasto>(ultimosGastos),
  }
}

export async function fetchInventoryData(): Promise<InventoryData> {
  const supabase = createClient()

  const [productos, presentaciones, movimientos] = await Promise.all([
    supabase.from('productos').select(PRODUCTO_COLUMNS).order('nombre'),
    supabase.from('presentaciones').select(PRESENTACION_COLUMNS).order('equivalencia_base'),
    supabase.from('movimientos_inventario').select(MOVIMIENTO_COLUMNS).order('created_at', { ascending: false }).limit(10),
  ])

  return {
    productos: rowsOf<Producto>(productos),
    presentaciones: rowsOf<Presentacion>(presentaciones),
    movimientos: rowsOf<MovimientoInventario>(movimientos),
  }
}
