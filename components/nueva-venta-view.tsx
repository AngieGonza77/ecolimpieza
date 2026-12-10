'use client'

import { useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { Plus, Trash2, X } from 'lucide-react'
import { VentaComprobanteById } from '@/components/venta-comprobante'
import { CONFIG_KEY, fetchConfiguracion } from '@/lib/ecolimpieza/admin-data'
import { METODOS_DIGITALES, isCajaOperational, type MetodoPago } from '@/lib/ecolimpieza/caja'
import { CAJA_KEY, INVENTORY_KEY, fetchCajaData, fetchInventoryData } from '@/lib/ecolimpieza/data'
import { registerSale, type SaleItem } from '@/lib/ecolimpieza/mutations'
import type { Presentacion, Producto, Profile } from '@/lib/ecolimpieza/types'
import { baseLabel, formatCurrency, formatQuantity, toUnidad } from '@/lib/ecolimpieza/units'

const METODOS: MetodoPago[] = ['Efectivo', ...METODOS_DIGITALES]
const OTRA_MEDIDA = 'otra'

type CartItem = {
  key: string
  productoId: string
  presentacionId: string | null
  nombre: string
  presentacion: string
  cantidad: number
  precio: number
  equivalenciaCustom?: number
  descripcionCustom?: string
}

type PagoDraft = { key: string; metodo: MetodoPago; monto: string }

function newPago(): PagoDraft {
  return { key: crypto.randomUUID(), metodo: 'Efectivo', monto: '' }
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function initialOf(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase() || '?'
}

export function NuevaVentaView({ profile }: { profile: Profile }) {
  const isJefa = profile.rol === 'jefa'
  const { data: inventario, error: inventarioError } = useSWR(INVENTORY_KEY, fetchInventoryData)
  const { data: caja } = useSWR(CAJA_KEY, fetchCajaData)
  const { data: configuracion } = useSWR(CONFIG_KEY, fetchConfiguracion)

  const [query, setQuery] = useState('')
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [envases, setEnvases] = useState('0')
  const [pagos, setPagos] = useState<PagoDraft[]>([newPago()])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [receiptId, setReceiptId] = useState<string | null>(null)

  if (receiptId) {
    return <VentaComprobanteById ventaId={receiptId} onNewSale={() => setReceiptId(null)} />
  }

  const cajaActual = caja?.caja ?? null
  const cajaOperativa = isCajaOperational(cajaActual)
  const descuentoUnit = configuracion?.descuento_envase ?? 500
  const envasesNumero = Number(envases)
  const envasesValidos = envases.trim() !== '' && Number.isInteger(envasesNumero) && envasesNumero >= 0
  const subtotal = sum(cart.map((item) => item.cantidad * item.precio))
  const descuento = envasesValidos ? envasesNumero * descuentoUnit : 0
  const total = Math.max(subtotal - descuento, 0)
  const pagado = sum(pagos.map((pago) => Number(pago.monto) || 0))
  const pagosCuadran = cart.length > 0 && total > 0 && Math.round(pagado * 100) === Math.round(total * 100)
  const puedeRegistrar = cajaOperativa && pagosCuadran && envasesValidos && !saving

  const productosVisibles = (inventario?.productos ?? []).filter(
    (producto) => producto.activo && producto.nombre.toLowerCase().includes(query.trim().toLowerCase()),
  )

  function addToCart(item: Omit<CartItem, 'key'>) {
    setCart((current) => {
      const existing = item.presentacionId
        ? current.find((line) => line.presentacionId === item.presentacionId)
        : undefined
      if (existing) {
        return current.map((line) => (line.key === existing.key ? { ...line, cantidad: line.cantidad + item.cantidad } : line))
      }
      return [...current, { ...item, key: crypto.randomUUID() }]
    })
  }

  function updateCartItem(key: string, patch: Partial<CartItem>) {
    setCart((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  function updatePago(key: string, patch: Partial<PagoDraft>) {
    setPagos((current) => current.map((pago) => (pago.key === key ? { ...pago, ...patch } : pago)))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cajaActual || !puedeRegistrar) return
    setError('')
    setSaving(true)
    const pagosValidos = pagos
      .filter((pago) => Number(pago.monto) > 0)
      .map((pago) => ({ metodo: pago.metodo, monto: Number(pago.monto) }))
    const items: SaleItem[] = cart.map((item) => ({
      producto_id: item.productoId,
      presentacion_id: item.presentacionId,
      cantidad: item.cantidad,
      precio_unitario: item.precio,
      ...(item.presentacionId
        ? {}
        : { equivalencia_custom: item.equivalenciaCustom, descripcion_custom: item.descripcionCustom }),
    }))
    try {
      const ventaId = await registerSale({
        cajaId: cajaActual.id,
        cantidadEnvases: envasesNumero,
        items,
        pagos: pagosValidos,
      })
      setCart([])
      setEnvases('0')
      setPagos([newPago()])
      setReceiptId(ventaId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo registrar la venta. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sale-layout">
      <section className="panel" aria-labelledby="catalogo-venta-title">
        <div className="panel-title">
          <h2 id="catalogo-venta-title">Productos</h2>
        </div>
        <input
          type="search"
          className="search-input"
          placeholder="Buscar producto por nombre"
          aria-label="Buscar producto por nombre"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {inventarioError && (
          <p role="alert" className="form-error">
            No pudimos cargar los productos.
          </p>
        )}
        {!inventario && !inventarioError && <p className="muted-note">Cargando productos…</p>}
        <ul className="kyte-grid" aria-label="Productos">
          {productosVisibles.map((producto) => (
            <li key={producto.id}>
              <button type="button" className="kyte-tile" onClick={() => setProductoSeleccionado(producto)}>
                <span className="kyte-thumb">
                  {producto.imagen_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={producto.imagen_url} alt="" loading="lazy" />
                  ) : (
                    <span aria-hidden="true">{initialOf(producto.nombre)}</span>
                  )}
                </span>
                <span className="kyte-name">{producto.nombre}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={handleSubmit} className="panel" aria-labelledby="carrito-title">
        <div className="panel-title">
          <h2 id="carrito-title">Carrito</h2>
        </div>
        {!cajaOperativa && (
          <p role="alert" className="form-error">
            No hay caja abierta. Ábrela en Caja y cierres para vender.
          </p>
        )}
        {cart.length === 0 ? (
          <p className="muted-note">Toca un producto para agregarlo.</p>
        ) : (
          <ul className="activity-list">
            {cart.map((item) => (
              <li key={item.key} className="activity-item cart-line">
                <div>
                  <b>{item.nombre}</b>
                  <small>{item.presentacion}</small>
                </div>
                <div className="cart-controls">
                  <label className="form-field">
                    Cantidad
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className="eco-input price-input"
                      value={item.cantidad}
                      onChange={(event) => updateCartItem(item.key, { cantidad: Math.max(Number(event.target.value) || 0, 0) })}
                    />
                  </label>
                  {isJefa ? (
                    <label className="form-field">
                      Precio
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="eco-input price-input"
                        value={item.precio}
                        onChange={(event) => updateCartItem(item.key, { precio: Math.max(Number(event.target.value) || 0, 0) })}
                      />
                    </label>
                  ) : (
                    <strong>{formatCurrency(item.precio)}</strong>
                  )}
                  <button
                    type="button"
                    className="ghost-btn"
                    aria-label={`Quitar ${item.nombre}`}
                    onClick={() => setCart((current) => current.filter((line) => line.key !== item.key))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="form-grid" style={{ marginTop: 16 }}>
          <label className="form-field">
            Envases devueltos ({formatCurrency(descuentoUnit)} c/u)
            <input type="number" min="0" step="1" className="eco-input" value={envases} onChange={(event) => setEnvases(event.target.value)} />
          </label>
        </div>

        <div className="receipt-totals">
          <p>
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </p>
          <p>
            <span>Descuento por envases</span>
            <strong>−{formatCurrency(descuento)}</strong>
          </p>
          <p className="receipt-total">
            <span>Total a pagar</span>
            <strong>{formatCurrency(total)}</strong>
          </p>
        </div>

        <fieldset className="presentation-block">
          <legend>Pagos (sin crédito)</legend>
          {pagos.map((pago) => (
            <div key={pago.key} className="cart-controls">
              <label className="form-field">
                Método
                <select className="eco-select" value={pago.metodo} onChange={(event) => updatePago(pago.key, { metodo: event.target.value as MetodoPago })}>
                  {METODOS.map((metodo) => (
                    <option key={metodo} value={metodo}>
                      {metodo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Monto
                <input type="number" min="0" step="1" className="eco-input price-input" value={pago.monto} onChange={(event) => updatePago(pago.key, { monto: event.target.value })} />
              </label>
              {pagos.length > 1 && (
                <button type="button" className="ghost-btn" aria-label="Quitar pago" onClick={() => setPagos((current) => current.filter((item) => item.key !== pago.key))}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="ghost-btn" onClick={() => setPagos((current) => [...current, newPago()])}>
            <Plus size={14} /> Agregar pago
          </button>
          <p className="muted-note">
            Pagado {formatCurrency(pagado)} de {formatCurrency(total)}
            {!pagosCuadran && cart.length > 0 ? ' · La suma debe coincidir exactamente con el total' : ''}
          </p>
        </fieldset>

        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={!puedeRegistrar}>
            {saving ? 'Registrando…' : 'Registrar venta'}
          </button>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>

      {productoSeleccionado && (
        <ProductoSheet
          producto={productoSeleccionado}
          presentaciones={(inventario?.presentaciones ?? []).filter(
            (presentacion: Presentacion) => presentacion.producto_id === productoSeleccionado.id && presentacion.activo,
          )}
          isJefa={isJefa}
          onAdd={(item) => {
            addToCart(item)
            setProductoSeleccionado(null)
          }}
          onClose={() => setProductoSeleccionado(null)}
        />
      )}
    </div>
  )
}

function ProductoSheet({
  producto,
  presentaciones,
  isJefa,
  onAdd,
  onClose,
}: {
  producto: Producto
  presentaciones: Presentacion[]
  isJefa: boolean
  onAdd: (item: Omit<CartItem, 'key'>) => void
  onClose: () => void
}) {
  const unidad = toUnidad(producto.unidad_base)
  const [seleccion, setSeleccion] = useState(presentaciones[0]?.id ?? (isJefa ? OTRA_MEDIDA : ''))
  const [cantidad, setCantidad] = useState('1')
  const [descripcion, setDescripcion] = useState('')
  const [equivalencia, setEquivalencia] = useState('')
  const [precioCustom, setPrecioCustom] = useState('')
  const [error, setError] = useState('')

  const cantidadNumero = Number(cantidad)
  const cantidadValida = Number.isInteger(cantidadNumero) && cantidadNumero > 0
  const esOtraMedida = seleccion === OTRA_MEDIDA

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!cantidadValida) return setError('La cantidad debe ser un número entero mayor que cero.')

    if (esOtraMedida) {
      const equivalenciaNumero = Number(equivalencia)
      const precio = Number(precioCustom)
      if (!Number.isFinite(equivalenciaNumero) || equivalenciaNumero <= 0) {
        return setError(`Indica cuánto descuenta del inventario (${baseLabel(unidad)}).`)
      }
      if (precioCustom.trim() === '' || !Number.isFinite(precio) || precio < 0) return setError('Indica un precio válido.')
      const etiqueta = descripcion.trim() || `A granel (${formatQuantity(equivalenciaNumero)} ${baseLabel(unidad)})`
      return onAdd({
        productoId: producto.id,
        presentacionId: null,
        nombre: producto.nombre,
        presentacion: etiqueta,
        cantidad: cantidadNumero,
        precio,
        equivalenciaCustom: equivalenciaNumero,
        descripcionCustom: etiqueta,
      })
    }

    const presentacion = presentaciones.find((item) => item.id === seleccion)
    if (!presentacion) return setError('Elige una presentación.')
    onAdd({
      productoId: producto.id,
      presentacionId: presentacion.id,
      nombre: producto.nombre,
      presentacion: presentacion.nombre,
      cantidad: cantidadNumero,
      precio: presentacion.precio_venta,
    })
  }

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Cerrar selector" onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="selector-title">
        <div className="sheet-head">
          <h2 id="selector-title">{producto.nombre}</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar selector" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form className="profile-form" onSubmit={handleAdd}>
          <fieldset className="sheet-options">
            <legend>Presentación</legend>
            {presentaciones.map((presentacion) => (
              <label key={presentacion.id} className="sheet-option">
                <input
                  type="radio"
                  name="presentacion"
                  value={presentacion.id}
                  checked={seleccion === presentacion.id}
                  onChange={() => setSeleccion(presentacion.id)}
                />
                <span>{presentacion.nombre}</span>
                <strong>{formatCurrency(presentacion.precio_venta)}</strong>
              </label>
            ))}
            {isJefa && (
              <label className="sheet-option">
                <input type="radio" name="presentacion" value={OTRA_MEDIDA} checked={esOtraMedida} onChange={() => setSeleccion(OTRA_MEDIDA)} />
                <span>Otra medida / a granel</span>
              </label>
            )}
          </fieldset>

          {esOtraMedida && (
            <div className="form-grid">
              <label className="form-field">
                Descripción (ej. 100 ml a granel)
                <input className="eco-input" value={descripcion} onChange={(event) => setDescripcion(event.target.value)} />
              </label>
              <label className="form-field">
                Cuánto descuenta del inventario ({baseLabel(unidad)})
                <input type="number" min="0" step="any" className="eco-input" value={equivalencia} onChange={(event) => setEquivalencia(event.target.value)} />
              </label>
              <label className="form-field">
                Precio de venta
                <input type="number" min="0" step="1" className="eco-input" value={precioCustom} onChange={(event) => setPrecioCustom(event.target.value)} />
              </label>
            </div>
          )}

          <label className="form-field">
            Cantidad a vender
            <input type="number" min="1" step="1" className="eco-input price-input" value={cantidad} onChange={(event) => setCantidad(event.target.value)} />
          </label>

          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={!cantidadValida}>
              Agregar al carrito
            </button>
          </div>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </form>
      </section>
    </div>
  )
}
