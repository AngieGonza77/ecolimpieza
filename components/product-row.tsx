import { PresentationPrice } from '@/components/presentation-price'
import type { Presentacion, Producto } from '@/lib/ecolimpieza/types'
import { formatStock, stockStatus, stockStatusLabel, toUnidad } from '@/lib/ecolimpieza/units'

export function ProductRow({ producto, presentaciones, isJefa }: { producto: Producto; presentaciones: Presentacion[]; isJefa: boolean }) {
  const unidad = toUnidad(producto.unidad_base)
  const status = stockStatus(producto)

  return (
    <article className="product-row">
      <header className="product-row-head">
        <div>
          <h3>{producto.nombre}</h3>
          <p>
            {producto.categoria ?? 'Sin categoría'}
            {producto.es_granel ? ' · Granel' : ''}
          </p>
        </div>
        <span className={`stock-badge stock-${status}`}>{stockStatusLabel(status)}</span>
      </header>
      <p className="stock-line">{formatStock(producto.stock_actual, unidad)}</p>
      {presentaciones.length > 0 ? (
        <ul className="presentation-list" aria-label={`Presentaciones de ${producto.nombre}`}>
          {presentaciones.map((presentacion) => (
            <PresentationPrice key={presentacion.id} presentacion={presentacion} isJefa={isJefa} />
          ))}
        </ul>
      ) : (
        <p className="muted-note">Sin presentaciones configuradas.</p>
      )}
    </article>
  )
}
