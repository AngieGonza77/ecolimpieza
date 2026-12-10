import { mutate } from 'swr'
import { createClient } from '@/lib/supabase/client'
import { CONFIG_KEY } from './admin-data'
import type { MetodoPago } from './caja'
import { CAJA_KEY, HOME_KEY, INVENTORY_KEY, VENTAS_KEY } from './data'
import { SESSION_KEY } from './session'
import type { UnidadBase } from './types'

export type NewPresentation = {
  nombre: string
  equivalencia_base: number
  precio_venta: number
  costo_opcional: number | null
}

export type NewProduct = {
  nombre: string
  categoria: string | null
  imagen_url: string | null
  es_granel: boolean
  unidad_base: UnidadBase
  stock_minimo: number
  stock_inicial: number
  presentaciones: NewPresentation[]
  profileId: string
}

export type PresentationDraft = NewPresentation & { id: string | null; activo: boolean }

export type ProductChanges = {
  nombre: string
  categoria: string | null
  imagen_url: string | null
  es_granel: boolean
  stock_minimo: number
}

export type SaleItem = {
  producto_id: string
  presentacion_id: string | null
  cantidad: number
  precio_unitario: number
  equivalencia_custom?: number
  descripcion_custom?: string
}

export type SalePayment = { metodo: MetodoPago; monto: number }

const CAJA_OPERATIVA_STATES = ['abierta', 'cierre_informativo']
const STOCK_EPSILON = 0.0005

function refreshCajaViews() {
  return Promise.all([mutate(CAJA_KEY), mutate(HOME_KEY)])
}

function refreshVentas() {
  return mutate((key) => typeof key === 'string' && key.startsWith(VENTAS_KEY))
}

export async function createProduct(input: NewProduct): Promise<void> {
  const supabase = createClient()

  const { data: product, error: productError } = await supabase
    .from('productos')
    .insert({
      nombre: input.nombre,
      categoria: input.categoria,
      imagen_url: input.imagen_url,
      es_granel: input.es_granel,
      unidad_base: input.unidad_base,
      stock_minimo: input.stock_minimo,
      stock_actual: input.stock_inicial,
    })
    .select('id')
    .single()
  if (productError) throw productError

  if (input.stock_inicial > 0) {
    const { error: movementError } = await supabase.from('movimientos_inventario').insert({
      producto_id: product.id,
      usuario_id: input.profileId,
      tipo: 'inventario_inicial',
      cantidad_base: input.stock_inicial,
      nota: 'Stock inicial al crear el producto',
    })
    if (movementError) throw movementError
  }

  const { error: presentationsError } = await supabase.from('presentaciones').insert(
    input.presentaciones.map((presentation) => ({ ...presentation, producto_id: product.id })),
  )
  if (presentationsError) throw presentationsError

  await mutate(INVENTORY_KEY)
}

export async function saveProduct(input: {
  productoId: string
  profileId: string
  producto: ProductChanges
  stockAnterior: number
  stockNuevo: number
  presentaciones: PresentationDraft[]
}): Promise<void> {
  const supabase = createClient()

  const { error: productError } = await supabase
    .from('productos')
    .update({ ...input.producto, updated_at: new Date().toISOString() })
    .eq('id', input.productoId)
  if (productError) throw productError

  const diferencia = input.stockNuevo - input.stockAnterior
  if (Math.abs(diferencia) >= STOCK_EPSILON) {
    const { data, error: stockError } = await supabase
      .from('productos')
      .update({ stock_actual: input.stockNuevo, updated_at: new Date().toISOString() })
      .eq('id', input.productoId)
      .eq('stock_actual', input.stockAnterior)
      .select('id')
    if (stockError) throw stockError
    if (!data?.length) throw new Error('El stock cambió mientras editabas. Actualiza la página e intenta de nuevo.')

    const { error: movementError } = await supabase.from('movimientos_inventario').insert({
      producto_id: input.productoId,
      usuario_id: input.profileId,
      tipo: 'ajuste',
      cantidad_base: Math.round(diferencia * 1000) / 1000,
      nota: 'Ajuste de stock desde la edición del producto',
    })
    if (movementError) throw movementError
  }

  for (const { id, activo, ...presentation } of input.presentaciones) {
    const values = { ...presentation, activo }
    const { error } = id
      ? await supabase.from('presentaciones').update(values).eq('id', id)
      : await supabase.from('presentaciones').insert({ ...values, producto_id: input.productoId })
    if (error) throw error
  }

  await mutate(INVENTORY_KEY)
}

export async function removeProduct(productoId: string): Promise<'deleted' | 'deactivated'> {
  const supabase = createClient()

  const [movimientos, detalles] = await Promise.all([
    supabase.from('movimientos_inventario').select('id', { count: 'exact', head: true }).eq('producto_id', productoId),
    supabase.from('detalle_ventas').select('id', { count: 'exact', head: true }).eq('producto_id', productoId),
  ])
  if (movimientos.error) throw movimientos.error
  if (detalles.error) throw detalles.error

  const hasHistory = (movimientos.count ?? 0) > 0 || (detalles.count ?? 0) > 0
  if (hasHistory) {
    const { error } = await supabase.from('productos').update({ activo: false, updated_at: new Date().toISOString() }).eq('id', productoId)
    if (error) throw error
    await mutate(INVENTORY_KEY)
    return 'deactivated'
  }

  const { error } = await supabase.from('productos').delete().eq('id', productoId)
  if (error) throw error
  await mutate(INVENTORY_KEY)
  return 'deleted'
}

export async function registerEntry(input: { productoId: string; cantidadBase: number; nota: string | null }): Promise<void> {
  const { error } = await createClient().rpc('eco_registrar_entrada_inventario', {
    p_producto_id: input.productoId,
    p_cantidad_base: input.cantidadBase,
    p_tipo: 'entrada',
    p_nota: input.nota,
  })
  if (error) throw error

  await Promise.all([mutate(INVENTORY_KEY), mutate(HOME_KEY)])
}

export async function updatePresentationPrice(presentationId: string, precio: number): Promise<void> {
  const { error } = await createClient()
    .from('presentaciones')
    .update({ precio_venta: precio })
    .eq('id', presentationId)
  if (error) throw error

  await mutate(INVENTORY_KEY)
}

export async function openCaja(input: { profileId: string; montoApertura: number }): Promise<void> {
  const { error } = await createClient().from('caja_sesiones').insert({
    usuario_apertura_id: input.profileId,
    monto_apertura: input.montoApertura,
  })
  if (error) throw error

  await refreshCajaViews()
}

export async function closeCaja(input: {
  cajaId: string
  definitivo: boolean
  efectivoContado: number
  diferencia: number
  observaciones: string | null
  profileId: string
}): Promise<void> {
  const { data, error } = await createClient()
    .from('caja_sesiones')
    .update({
      estado: input.definitivo ? 'cerrada_definitiva' : 'cierre_informativo',
      efectivo_contado: input.efectivoContado,
      diferencia: input.diferencia,
      observaciones: input.observaciones,
      cerrada_por_id: input.profileId,
      cerrada_at: new Date().toISOString(),
    })
    .eq('id', input.cajaId)
    .in('estado', CAJA_OPERATIVA_STATES)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('La caja ya cambió de estado. Actualiza la página.')

  await refreshCajaViews()
}

export async function reopenCaja(input: { cajaId: string; motivo: string }): Promise<void> {
  const { error } = await createClient().rpc('eco_reabrir_caja', {
    p_caja_id: input.cajaId,
    p_motivo: input.motivo,
  })
  if (error) throw error

  await refreshCajaViews()
}

export async function registerGasto(input: {
  cajaId: string
  profileId: string
  concepto: string
  valor: number
  autorizadoPor: string
  constancia: string | null
  comprobanteUrl: string | null
}): Promise<void> {
  const { error } = await createClient().from('gastos').insert({
    caja_id: input.cajaId,
    registrado_por_id: input.profileId,
    concepto: input.concepto,
    valor: input.valor,
    autorizado_por: input.autorizadoPor,
    constancia_autorizacion: input.constancia,
    comprobante_url: input.comprobanteUrl,
  })
  if (error) throw error

  await refreshCajaViews()
}

export async function deleteGasto(input: { gastoId: string; motivo: string }): Promise<void> {
  const { error } = await createClient().rpc('eco_eliminar_gasto', {
    p_gasto_id: input.gastoId,
    p_motivo: input.motivo,
  })
  if (error) throw error

  await refreshCajaViews()
}

export async function registerSale(input: {
  cajaId: string
  cantidadEnvases: number
  items: SaleItem[]
  pagos: SalePayment[]
}): Promise<string> {
  const { data, error } = await createClient().rpc('eco_registrar_venta', {
    p_caja_id: input.cajaId,
    p_cantidad_envases: input.cantidadEnvases,
    p_items: input.items,
    p_pagos: input.pagos,
  })
  if (error) throw new Error(error.message)

  await Promise.all([mutate(INVENTORY_KEY), refreshCajaViews(), refreshVentas()])
  return data as string
}

export async function deleteVenta(input: { ventaId: string; motivo: string }): Promise<void> {
  const { error } = await createClient().rpc('eco_eliminar_venta', {
    p_venta_id: input.ventaId,
    p_motivo: input.motivo,
  })
  if (error) throw error

  await Promise.all([mutate(INVENTORY_KEY), refreshCajaViews(), refreshVentas()])
}

export async function saveConfiguracion(input: { nombreNegocio: string; descuentoEnvase: number }): Promise<void> {
  const { data, error } = await createClient()
    .from('configuracion')
    .update({
      nombre_negocio: input.nombreNegocio,
      descuento_envase: input.descuentoEnvase,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('No se encontró la configuración del negocio.')

  await mutate(CONFIG_KEY)
}

export async function updateOwnName(profileId: string, nombreCompleto: string): Promise<void> {
  const { data, error } = await createClient()
    .from('profiles')
    .update({ nombre_completo: nombreCompleto, updated_at: new Date().toISOString() })
    .eq('id', profileId)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('Tu cuenta no tiene permiso para cambiar el nombre.')

  await mutate(SESSION_KEY)
}
