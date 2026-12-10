import { mutate } from 'swr'
import { createClient } from '@/lib/supabase/client'
import { CAJA_KEY, HOME_KEY, INVENTORY_KEY } from './data'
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
  es_granel: boolean
  unidad_base: UnidadBase
  stock_minimo: number
  presentaciones: NewPresentation[]
}

const CAJA_OPERATIVA_STATES = ['abierta', 'cierre_informativo']

function refreshCajaViews() {
  return Promise.all([mutate(CAJA_KEY), mutate(HOME_KEY)])
}

export async function createProduct(input: NewProduct): Promise<void> {
  const supabase = createClient()

  const { data: product, error: productError } = await supabase
    .from('productos')
    .insert({
      nombre: input.nombre,
      categoria: input.categoria,
      es_granel: input.es_granel,
      unidad_base: input.unidad_base,
      stock_minimo: input.stock_minimo,
    })
    .select('id')
    .single()
  if (productError) throw productError

  const { error: presentationsError } = await supabase.from('presentaciones').insert(
    input.presentaciones.map((presentation) => ({ ...presentation, producto_id: product.id })),
  )
  if (presentationsError) throw presentationsError

  await mutate(INVENTORY_KEY)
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

export async function reopenCaja(input: { cajaId: string; estadoAnterior: string; profileId: string }): Promise<void> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('caja_sesiones')
    .update({ estado: 'abierta' })
    .eq('id', input.cajaId)
    .eq('estado', input.estadoAnterior)
    .select('id')
  if (error) throw error
  if (!data?.length) throw new Error('La caja ya cambió de estado. Actualiza la página.')

  const { error: auditError } = await supabase.from('audit_logs').insert({
    actor_id: input.profileId,
    accion: 'caja_reabierta',
    tabla: 'caja_sesiones',
    registro_id: input.cajaId,
    detalles: { estado_anterior: input.estadoAnterior },
  })
  if (auditError) throw auditError

  await refreshCajaViews()
}

export async function registerGasto(input: {
  cajaId: string
  profileId: string
  concepto: string
  valor: number
  autorizadoPor: string
  constancia: string | null
}): Promise<void> {
  const { error } = await createClient().from('gastos').insert({
    caja_id: input.cajaId,
    registrado_por_id: input.profileId,
    concepto: input.concepto,
    valor: input.valor,
    autorizado_por: input.autorizadoPor,
    constancia_autorizacion: input.constancia,
  })
  if (error) throw error

  await refreshCajaViews()
}
