import { mutate } from 'swr'
import { createClient } from '@/lib/supabase/client'
import { INVENTORY_KEY } from './data'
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

export async function registerEntry(input: {
  productoId: string
  cantidadBase: number
  nota: string | null
  profileId: string
}): Promise<void> {
  const supabase = createClient()

  const { data: current, error: readError } = await supabase
    .from('productos')
    .select('stock_actual')
    .eq('id', input.productoId)
    .single()
  if (readError) throw readError

  const { data: updated, error: updateError } = await supabase
    .from('productos')
    .update({
      stock_actual: Number(current.stock_actual) + input.cantidadBase,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.productoId)
    .eq('stock_actual', current.stock_actual)
    .select('id')
  if (updateError) throw updateError
  if (!updated?.length) {
    throw new Error('El stock cambió mientras registrabas la entrada. Intenta de nuevo.')
  }

  const { error: movementError } = await supabase.from('movimientos_inventario').insert({
    producto_id: input.productoId,
    usuario_id: input.profileId,
    tipo: 'entrada',
    cantidad_base: input.cantidadBase,
    nota: input.nota,
  })
  if (movementError) throw movementError

  await mutate(INVENTORY_KEY)
}

export async function updatePresentationPrice(presentationId: string, precio: number): Promise<void> {
  const { error } = await createClient()
    .from('presentaciones')
    .update({ precio_venta: precio })
    .eq('id', presentationId)
  if (error) throw error

  await mutate(INVENTORY_KEY)
}
