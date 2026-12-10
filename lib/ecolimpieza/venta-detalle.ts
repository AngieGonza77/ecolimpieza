import { createClient } from '@/lib/supabase/client'
import { fetchConfiguracion } from './admin-data'
import { rowsOf } from './data'

export type VentaLinea = { nombre: string; presentacion: string; cantidad: number; precio: number; subtotal: number }
export type VentaPagoDetalle = { metodo: string; monto: number }

export type VentaDetalle = {
  numero: number
  fecha: string
  vendedora: string
  negocio: string
  envases: number
  descuento: number
  subtotal: number
  total: number
  lineas: VentaLinea[]
  pagos: VentaPagoDetalle[]
}

type VentaRow = {
  numero_venta: number
  subtotal: number
  descuento_envases: number
  total: number
  cantidad_envases: number
  vendedora_id: string
  created_at: string
}

type DetalleRow = {
  producto_id: string
  presentacion_id: string | null
  descripcion_custom: string | null
  cantidad: number
  precio_unitario: number
  subtotal: number
}

export async function fetchVentaDetalle(ventaId: string): Promise<VentaDetalle> {
  const supabase = createClient()

  const [ventaRes, detallesRes, pagosRes, configuracion] = await Promise.all([
    supabase
      .from('ventas')
      .select('numero_venta,subtotal,descuento_envases,total,cantidad_envases,vendedora_id,created_at')
      .eq('id', ventaId),
    supabase
      .from('detalle_ventas')
      .select('producto_id,presentacion_id,descripcion_custom,cantidad,precio_unitario,subtotal')
      .eq('venta_id', ventaId),
    supabase.from('pagos_venta').select('metodo,monto').eq('venta_id', ventaId),
    fetchConfiguracion(),
  ])

  const venta = rowsOf<VentaRow>(ventaRes)[0]
  if (!venta) throw new Error('No encontramos esta venta.')
  const detalles = rowsOf<DetalleRow>(detallesRes)
  const productoIds = [...new Set(detalles.map((detalle) => detalle.producto_id))]
  const presentacionIds = [
    ...new Set(detalles.flatMap((detalle) => (detalle.presentacion_id ? [detalle.presentacion_id] : []))),
  ]

  const [productosRes, presentacionesRes, perfilRes] = await Promise.all([
    supabase.from('productos').select('id,nombre').in('id', productoIds),
    supabase.from('presentaciones').select('id,nombre').in('id', presentacionIds),
    supabase.from('profiles').select('id,nombre_completo').eq('id', venta.vendedora_id),
  ])

  const nombresProducto = new Map(rowsOf<{ id: string; nombre: string }>(productosRes).map((item): [string, string] => [item.id, item.nombre]))
  const nombresPresentacion = new Map(
    rowsOf<{ id: string; nombre: string }>(presentacionesRes).map((item): [string, string] => [item.id, item.nombre]),
  )
  const vendedora = rowsOf<{ id: string; nombre_completo: string }>(perfilRes)[0]?.nombre_completo ?? 'Sin nombre'

  return {
    numero: venta.numero_venta,
    fecha: venta.created_at,
    vendedora,
    negocio: configuracion.nombre_negocio,
    envases: venta.cantidad_envases,
    descuento: venta.descuento_envases,
    subtotal: venta.subtotal,
    total: venta.total,
    lineas: detalles.map((detalle) => ({
      nombre: nombresProducto.get(detalle.producto_id) ?? 'Producto',
      presentacion:
        (detalle.presentacion_id && nombresPresentacion.get(detalle.presentacion_id)) || detalle.descripcion_custom || '',
      cantidad: detalle.cantidad,
      precio: detalle.precio_unitario,
      subtotal: detalle.subtotal,
    })),
    pagos: rowsOf<VentaPagoDetalle>(pagosRes),
  }
}
