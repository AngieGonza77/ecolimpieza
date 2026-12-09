'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { PackagePlus, Plus } from 'lucide-react'
import { EntryForm } from '@/components/entry-form'
import { NewProductForm } from '@/components/new-product-form'
import { ProductRow } from '@/components/product-row'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { INVENTORY_KEY, fetchInventoryData } from '@/lib/ecolimpieza/data'
import { baseLabel, formatQuantity, toUnidad } from '@/lib/ecolimpieza/units'

type ActivePanel = 'none' | 'new-product' | 'entry'

export function InventoryView({ isJefa, profileId }: { isJefa: boolean; profileId: string }) {
  const { data, error } = useSWR(INVENTORY_KEY, fetchInventoryData)
  const [query, setQuery] = useState('')
  const [activePanel, setActivePanel] = useState<ActivePanel>('none')

  const productos = useMemo(() => (data?.productos ?? []).filter((producto) => producto.activo), [data])
  const productosVisibles = useMemo(() => {
    const term = query.trim().toLowerCase()
    return productos.filter((producto) => producto.nombre.toLowerCase().includes(term))
  }, [productos, query])
  const presentacionesPorProducto = useMemo(() => {
    const groups = new Map<string, NonNullable<typeof data>['presentaciones']>()
    for (const presentacion of data?.presentaciones ?? []) {
      if (!presentacion.activo) continue
      groups.set(presentacion.producto_id, [...(groups.get(presentacion.producto_id) ?? []), presentacion])
    }
    return groups
  }, [data])
  const productosPorId = useMemo(() => new Map((data?.productos ?? []).map((producto) => [producto.id, producto])), [data])

  function togglePanel(panel: ActivePanel) {
    setActivePanel((current) => (current === panel ? 'none' : panel))
  }

  return (
    <>
      <section className="panel inventory-toolbar" aria-label="Buscar y acciones de inventario">
        <input
          type="search"
          className="search-input"
          placeholder="Buscar producto por nombre"
          aria-label="Buscar producto por nombre"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {isJefa && (
          <div className="toolbar-actions">
            <button
              type="button"
              className="primary-btn"
              aria-expanded={activePanel === 'new-product'}
              onClick={() => togglePanel('new-product')}
            >
              <Plus size={15} /> Nuevo producto
            </button>
            <button
              type="button"
              className="ghost-btn"
              aria-expanded={activePanel === 'entry'}
              onClick={() => togglePanel('entry')}
            >
              <PackagePlus size={15} /> Registrar entrada / Inventario inicial
            </button>
          </div>
        )}
      </section>

      {isJefa && activePanel === 'new-product' && <NewProductForm onDone={() => setActivePanel('none')} />}
      {isJefa && activePanel === 'entry' && (
        <EntryForm productos={productos} profileId={profileId} onDone={() => setActivePanel('none')} />
      )}

      {error && (
        <p role="alert" className="form-error">
          No pudimos cargar el inventario. Intenta de nuevo.
        </p>
      )}

      <div className="inventory-grid">
        <section className="panel" aria-labelledby="existencias-title">
          <div className="panel-title">
            <h2 id="existencias-title">Existencias</h2>
            <span>{productosVisibles.length} productos</span>
          </div>
          {!data && !error && <p className="muted-note">Cargando inventario…</p>}
          {data && productosVisibles.length === 0 && (
            <p className="muted-note">{query ? 'Ningún producto coincide con la búsqueda.' : 'Aún no hay productos registrados.'}</p>
          )}
          <div className="product-list">
            {productosVisibles.map((producto) => (
              <ProductRow
                key={producto.id}
                producto={producto}
                presentaciones={presentacionesPorProducto.get(producto.id) ?? []}
                isJefa={isJefa}
              />
            ))}
          </div>
        </section>

        <section className="panel" aria-labelledby="movimientos-title">
          <div className="panel-title">
            <h2 id="movimientos-title">Movimientos recientes</h2>
          </div>
          {data && data.movimientos.length === 0 && <p className="muted-note">Aún no hay movimientos registrados.</p>}
          {data && data.movimientos.length > 0 && (
            <ul className="activity-list">
              {data.movimientos.map((movimiento) => {
                const producto = productosPorId.get(movimiento.producto_id)
                const unidad = toUnidad(producto?.unidad_base ?? 'unidad')
                return (
                  <li key={movimiento.id} className="activity-item">
                    <div>
                      <b>{producto?.nombre ?? 'Producto eliminado'}</b>
                      <small>
                        {movimiento.tipo === 'entrada' ? 'Entrada' : movimiento.tipo} · {formatActivityDate(movimiento.created_at)}
                      </small>
                    </div>
                    <strong>
                      +{formatQuantity(movimiento.cantidad_base)} {baseLabel(unidad)}
                    </strong>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
