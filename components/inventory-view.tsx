'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { PackagePlus, Plus } from 'lucide-react'
import { EntryForm } from '@/components/entry-form'
import { NewProductForm } from '@/components/new-product-form'
import { ProductRow } from '@/components/product-row'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { INVENTORY_KEY, fetchInventoryData } from '@/lib/ecolimpieza/data'
import type { MovimientoInventario, Producto } from '@/lib/ecolimpieza/types'
import { baseLabel, formatQuantity, toUnidad } from '@/lib/ecolimpieza/units'

type ActivePanel = 'none' | 'new-product' | 'entry'

const TIPO_LABEL: Record<string, string> = {
  inventario_inicial: 'Inventario inicial',
  entrada: 'Entrada',
  entrada_compra: 'Compra',
  venta: 'Venta',
  ajuste: 'Ajuste',
}

function formatMovimiento(movimiento: MovimientoInventario, producto: Producto | undefined) {
  const unidad = toUnidad(producto?.unidad_base ?? 'unidad')
  const cantidad = movimiento.cantidad_base
  const signo = cantidad < 0 ? '-' : '+'
  return {
    texto: `${signo}${formatQuantity(Math.abs(cantidad))} ${baseLabel(unidad)}`,
    esSalida: cantidad < 0,
  }
}

export function InventoryView({ isJefa, profileId }: { isJefa: boolean; profileId: string }) {
  const { data, error } = useSWR(INVENTORY_KEY, fetchInventoryData)
  const [query, setQuery] = useState('')
  const [activePanel, setActivePanel] = useState<ActivePanel>('none')

  const productos = useMemo(() => (data?.productos ?? []).filter((producto) => producto.activo), [data])
  const productosFiltrados = useMemo(() => {
    const term = query.trim().toLowerCase()
    return productos.filter((producto) => producto.nombre.toLowerCase().includes(term))
  }, [productos, query])
  const presentacionesPorProducto = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['presentaciones']>()
    for (const presentacion of data?.presentaciones ?? []) {
      const list = map.get(presentacion.producto_id) ?? []
      list.push(presentacion)
      map.set(presentacion.producto_id, list)
    }
    return map
  }, [data])
  const productosPorId = useMemo(() => new Map((data?.productos ?? []).map((producto) => [producto.id, producto])), [data])

  function togglePanel(panel: ActivePanel) {
    setActivePanel((current) => (current === panel ? 'none' : panel))
  }

  return (
    <>
      <section className="panel inventory-toolbar" aria-label="Acciones de inventario">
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
              onClick={() => togglePanel('new-product')}
              aria-expanded={activePanel === 'new-product'}
            >
              <Plus size={15} /> Nuevo producto
            </button>
            <button type="button" className="ghost-btn" onClick={() => togglePanel('entry')} aria-expanded={activePanel === 'entry'}>
              <PackagePlus size={15} /> Registrar entrada / Inventario inicial
            </button>
          </div>
        )}
      </section>

      {isJefa && activePanel === 'new-product' && (
        <NewProductForm profileId={profileId} onDone={() => setActivePanel('none')} />
      )}
      {isJefa && activePanel === 'entry' && <EntryForm productos={productos} onDone={() => setActivePanel('none')} />}
      {error && (
        <p role="alert" className="form-error">
          No pudimos cargar el inventario.
        </p>
      )}

      <div className="inventory-grid">
        <section className="panel" aria-labelledby="existencias-title">
          <div className="panel-title">
            <h2 id="existencias-title">Existencias</h2>
            <span>{productosFiltrados.length} productos</span>
          </div>
          {!data ? (
            <p className="muted-note">Cargando…</p>
          ) : productosFiltrados.length === 0 ? (
            <div className="empty-state">
              <h3>Sin productos</h3>
              <p>Agrega tu primer producto para empezar a controlar el inventario.</p>
            </div>
          ) : (
            <div className="product-list">
              {productosFiltrados.map((producto) => (
                <ProductRow
                  key={producto.id}
                  producto={producto}
                  presentaciones={presentacionesPorProducto.get(producto.id) ?? []}
                  isJefa={isJefa}
                  profileId={profileId}
                />
              ))}
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="movimientos-title">
          <div className="panel-title">
            <h2 id="movimientos-title">Movimientos recientes</h2>
          </div>
          {!data ? (
            <p className="muted-note">Cargando…</p>
          ) : data.movimientos.length === 0 ? (
            <p className="muted-note">Aún no hay movimientos registrados.</p>
          ) : (
            <ul className="activity-list">
              {data.movimientos.map((movimiento) => {
                const producto = productosPorId.get(movimiento.producto_id)
                const { texto, esSalida } = formatMovimiento(movimiento, producto)
                return (
                  <li key={movimiento.id} className="activity-item">
                    <div>
                      <b>{producto?.nombre ?? 'Producto eliminado'}</b>
                      <small>
                        {TIPO_LABEL[movimiento.tipo] ?? movimiento.tipo} · {formatActivityDate(movimiento.created_at)}
                      </small>
                    </div>
                    <strong className={esSalida ? 'movement-out' : 'movement-in'}>{texto}</strong>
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
