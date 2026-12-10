import { createClient } from '@/lib/supabase/client'
import { rowsOf } from './data'
import type { Rol } from './types'

export const CONFIG_KEY = 'ecolimpieza:config'
export const USUARIOS_KEY = 'ecolimpieza:usuarios'
export const INFORME_KEY = 'ecolimpieza:informe'

export type Configuracion = { nombre_negocio: string; descuento_envase: number }

export type UsuarioPerfil = {
  id: string
  nombre_completo: string
  rol: Rol
  activo: boolean
  created_at: string
}

export type InformeVenta = {
  id: string
  numero_venta: number
  total: number
  vendedora_id: string
  created_at: string
  cantidad_envases: number
  descuento_envases: number
}

export type InformePago = { venta_id: string; metodo: string; monto: number }
export type InformeDetalle = { venta_id: string; producto_id: string; cantidad: number; subtotal: number }
export type InformeGasto = { concepto: string; valor: number; autorizado_por: string; created_at: string }

export type InformeData = {
  ventas: InformeVenta[]
  pagos: InformePago[]
  detalles: InformeDetalle[]
  gastos: InformeGasto[]
  nombres: Record<string, string>
  productos: Record<string, string>
}

const DEFAULT_CONFIGURACION: Configuracion = { nombre_negocio: 'Ecolimpieza', descuento_envase: 500 }

export async function fetchConfiguracion(): Promise<Configuracion> {
  const rows = rowsOf<Configuracion>(
    await createClient().from('configuracion').select('nombre_negocio,descuento_envase').eq('id', 1),
  )
  return rows[0] ?? DEFAULT_CONFIGURACION
}

export async function fetchUsuarios(): Promise<UsuarioPerfil[]> {
  return rowsOf<UsuarioPerfil>(
    await createClient().from('profiles').select('id,nombre_completo,rol,activo,created_at').order('created_at', { ascending: true }),
  )
}

function startOfDay(day: string): string {
  return new Date(`${day}T00:00:00`).toISOString()
}

function startOfNextDay(day: string): string {
  const date = new Date(`${day}T00:00:00`)
  date.setDate(date.getDate() + 1)
  return date.toISOString()
}

export async function fetchInforme(desde: string, hasta: string): Promise<InformeData> {
  const supabase = createClient()
  const inicio = startOfDay(desde)
  const fin = startOfNextDay(hasta)

  const [ventasRes, gastosRes, productosRes] = await Promise.all([
    supabase
      .from('ventas')
      .select('id,numero_venta,total,vendedora_id,created_at,cantidad_envases,descuento_envases')
      .gte('created_at', inicio)
      .lt('created_at', fin)
      .order('created_at', { ascending: true }),
    supabase
      .from('gastos')
      .select('concepto,valor,autorizado_por,created_at')
      .gte('created_at', inicio)
      .lt('created_at', fin)
      .order('created_at', { ascending: true }),
    supabase.from('productos').select('id,nombre'),
  ])

  const ventas = rowsOf<InformeVenta>(ventasRes)
  const ventaIds = ventas.map((venta) => venta.id)
  const vendedoraIds = [...new Set(ventas.map((venta) => venta.vendedora_id))]

  let pagos: InformePago[] = []
  let detalles: InformeDetalle[] = []
  const nombres: Record<string, string> = {}
  if (ventaIds.length > 0) {
    const [pagosRes, detallesRes, perfilesRes] = await Promise.all([
      supabase.from('pagos_venta').select('venta_id,metodo,monto').in('venta_id', ventaIds),
      supabase.from('detalle_ventas').select('venta_id,producto_id,cantidad,subtotal').in('venta_id', ventaIds),
      supabase.from('profiles').select('id,nombre_completo').in('id', vendedoraIds),
    ])
    pagos = rowsOf<InformePago>(pagosRes)
    detalles = rowsOf<InformeDetalle>(detallesRes)
    for (const perfil of rowsOf<{ id: string; nombre_completo: string }>(perfilesRes)) {
      nombres[perfil.id] = perfil.nombre_completo
    }
  }

  const productos: Record<string, string> = {}
  for (const producto of rowsOf<{ id: string; nombre: string }>(productosRes)) {
    productos[producto.id] = producto.nombre
  }

  return {
    ventas,
    pagos,
    detalles,
    gastos: rowsOf<InformeGasto>(gastosRes),
    nombres,
    productos,
  }
}
