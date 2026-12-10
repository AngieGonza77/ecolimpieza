import { createClient } from '@/lib/supabase/client'
import type { CajaData, PagoVenta, VentaCaja } from './caja'
import type { CajaSesion, Gasto, MovimientoInventario, Presentacion, Producto, Venta } from './types'

export const HOME_KEY = 'ecolimpieza:home'
export const INVENTORY_KEY = 'ecolimpieza:inventory'
export const CAJA_KEY = 'ecolimpieza:caja'
export const VENTAS_KEY = 'ecolimpieza:ventas'

const VENTA_COLUMNS = 'id,numero_venta,total,created_at'
const VENTA_LIST_COLUMNS = 'id,numero_venta,total,cantidad_envases,descuento_envases,vendedora_id,created_at'
const GASTO_COLUMNS = 'id,concepto,valor,comprobante_url,created_at'
const PRODUCTO_COLUMNS = 'id,nombre,categoria,imagen_url,es_granel,unidad_base,stock_actual,stock_minimo,activo'
const PRESENTACION_COLUMNS = 'id,producto_id,nombre,equivalencia_base,precio_venta,costo_opcional,activo'
const MOVIMIENTO_COLUMNS = 'id,producto_id,tipo,cantidad_base,nota,created_at'
const CAJA_COLUMNS = 'id,fecha,usuario_apertura_id,monto_apertura,estado,efectivo_contado,diferencia,observaciones,cerrada_por_id,cerrada_at,created_at'

export type ProductoResumen = Pick<Producto, 'id' | 'nombre' | 'unidad_base' | 'stock_actual' | 'stock_minimo' | 'activo'>

export type HomeData = {
  ventasHoy: Venta[]
  gastosHoy: Gasto[]
  productos: ProductoResumen[]
  ultimasVentas: Venta[]
  ultimosGastos: Gasto[]
}

export type InventoryData = {
  productos: Producto[]
  presentaciones: Presentacion[]
  movimientos: MovimientoInventario[]
}

export type VentaListItem = {
  id: string
  numero_venta: number
  total: number
  cantidad_envases: number
  descuento_envases: number
  vendedora_id: string
  created_at: string
}

export type VentasData = { ventas: VentaListItem[]; nombres: Record<string, string> }

type QueryResult<T> = { data: T[] | null; error: { message: string } | null }

export function rowsOf<T>(result: QueryResult<T>): T[] {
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

  const [ventasHoy, gastosHoy, productos, ultimasVentas, ultimosGastos] = await Promise.all([
    supabase.from('ventas').select(VENTA_COLUMNS).gte('created_at', since),
    supabase.from('gastos').select(GASTO_COLUMNS).gte('created_at', since),
    supabase.from('productos').select('id,nombre,unidad_base,stock_actual,stock_minimo,activo').eq('activo', true),
    supabase.from('ventas').select(VENTA_COLUMNS).order('created_at', { ascending: false }).limit(5),
    supabase.from('gastos').select(GASTO_COLUMNS).order('created_at', { ascending: false }).limit(5),
  ])

  return {
    ventasHoy: rowsOf<Venta>(ventasHoy),
    gastosHoy: rowsOf<Gasto>(gastosHoy),
    productos: rowsOf<ProductoResumen>(productos),
    ultimasVentas: rowsOf<Venta>(ultimasVentas),
    ultimosGastos: rowsOf<Gasto>(ultimosGastos),
  }
}

export async function fetchCajaData(): Promise<CajaData> {
  const supabase = createClient()

  const cajas = rowsOf<CajaSesion>(
    await supabase.from('caja_sesiones').select(CAJA_COLUMNS).order('created_at', { ascending: false }).limit(1),
  )
  const caja = cajas[0] ?? null
  if (!caja) return { caja: null, ventas: [], pagos: [], gastos: [] }

  const [ventas, gastos] = await Promise.all([
    supabase.from('ventas').select('id,total').eq('caja_id', caja.id),
    supabase.from('gastos').select(GASTO_COLUMNS).eq('caja_id', caja.id).order('created_at', { ascending: false }),
  ])

  const ventaRows = rowsOf<VentaCaja>(ventas)
  const pagos = ventaRows.length
    ? rowsOf<PagoVenta>(
        await supabase.from('pagos_venta').select('venta_id,metodo,monto').in('venta_id', ventaRows.map((venta) => venta.id)),
      )
    : []

  return { caja, ventas: ventaRows, pagos, gastos: rowsOf<Gasto>(gastos) }
}

export async function fetchVentasData(profileId: string, isJefa: boolean): Promise<VentasData> {
  const supabase = createClient()
  const base = supabase.from('ventas').select(VENTA_LIST_COLUMNS).order('created_at', { ascending: false }).limit(50)
  const ventas = rowsOf<VentaListItem>(isJefa ? await base : await base.eq('vendedora_id', profileId))

  const nombres: Record<string, string> = {}
  const vendedoraIds = [...new Set(ventas.map((venta) => venta.vendedora_id))]
  if (isJefa && vendedoraIds.length > 0) {
    const perfiles = rowsOf<{ id: string; nombre_completo: string }>(
      await supabase.from('profiles').select('id,nombre_completo').in('id', vendedoraIds),
    )
    for (const perfil of perfiles) nombres[perfil.id] = perfil.nombre_completo
  }

  return { ventas, nombres }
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
