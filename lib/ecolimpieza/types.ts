export type Rol = 'jefa' | 'vendedora'

export type Profile = {
  id: string
  nombre_completo: string
  rol: Rol
  activo: boolean
}

export type UnidadBase = 'ml' | 'g' | 'unidad'

export type Producto = {
  id: string
  nombre: string
  categoria: string | null
  es_granel: boolean
  unidad_base: string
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

export type Venta = {
  id: string
  numero_venta: number
  total: number
  created_at: string
}

export type Gasto = {
  id: string
  concepto: string
  valor: number
  created_at: string
}
