export type Rol = 'jefa' | 'vendedora'

export type Profile = { id: string; nombre_completo: string; rol: Rol; activo: boolean }

export type UnidadBase = 'ml' | 'g' | 'unidad'

export type Producto = {
  id: string
  nombre: string
  categoria: string | null
  imagen_url: string | null
  es_granel: boolean
  unidad_base: UnidadBase
  stock_actual: number
  stock_minimo: number
  activo: boolean
}

export type Presentacion = {
  id: string
  producto_id: string
  nombre: string
  equivalencia_base: number
  precio_venta: number
  costo_opcional: number | null
  activo: boolean
}

export type MovimientoInventario = {
  id: string
  producto_id: string
  tipo: string
  cantidad_base: number
  nota: string | null
  created_at: string
}

export type Venta = { id: string; numero_venta: number; total: number; created_at: string }

export type EstadoCaja = 'abierta' | 'cierre_informativo' | 'cerrada_definitiva'

export type CajaSesion = {
  id: string
  fecha: string
  usuario_apertura_id: string
  monto_apertura: number
  estado: EstadoCaja
  efectivo_contado: number | null
  diferencia: number | null
  observaciones: string | null
  cerrada_por_id: string | null
  cerrada_at: string | null
  created_at: string
}

export type Gasto = {
  id: string
  concepto: string
  valor: number
  comprobante_url: string | null
  created_at: string
}
