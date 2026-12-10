'use client'

import { useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { Plus, Trash2 } from 'lucide-react'
import { VentaComprobante, type Receipt } from '@/components/venta-comprobante'
import { CONFIG_KEY, fetchConfiguracion } from '@/lib/ecolimpieza/admin-data'
import { METODOS_DIGITALES, isCajaOperational, type MetodoPago } from '@/lib/ecolimpieza/caja'
import { CAJA_KEY, INVENTORY_KEY, fetchCajaData, fetchInventoryData } from '@/lib/ecolimpieza/data'
import { registerSale } from '@/lib/ecolimpieza/mutations'
import type { Presentacion, Producto, Profile } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

const METODOS: MetodoPago[] = ['Efectivo', ...METODOS_DIGITALES]

type CartItem = {
  key: string
  productoId: string
  presentacionId: string
  nombre: string
  presentacion: string
  cantidad: number
  precio: number
}

type PagoDraft = { key: string; metodo: MetodoPago; monto: string }

function newPago(): PagoDraft {
  return { key: crypto.randomUUID(), metodo: 'Efectivo', monto: '' }
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function NuevaVentaView({ profile }: { profile: Profile }) {
  const isJefa = profile.rol === 'jefa'
  const { data: inventario, error: inventarioError } = useSWR(INVENTORY_KEY, fetchInventoryData)
  const { data: caja } = useSWR(CAJA_KEY, fetchCajaData)
  const { data: configuracion } = useSWR(CONFIG_KEY, fetchConfiguracion)

  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [envases, setEnvases] = useState('0')
  const [pagos, setPagos] = useState<PagoDraft[]>([newPago()])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  if (receipt) {
    return <VentaComprobante receipt={receipt} onNewSale={() => setReceipt(null)} />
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

  function addToCart(producto: Producto, presentacion: Presentacion, cantidad: number) {
    setCart((current) => {
      const existing = current.find((item) => item.presentacionId === presentacion.id)
      if (existing) {
        return current.map((item) => (item.key === existing.key ? { ...item, cantidad: item.cantidad + cantidad } : item))
      }
      return [
        ...current,
        {
          key: crypto.randomUUID(),
          productoId: producto.id,
          presentacionId: presentacion.id,
          nombre: producto.nombre,
          presentacion: presentacion.nombre,
          cantidad,
          precio: presentacion.precio_venta,
        },
      ]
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
    const pagosValidos = pagos.filter((pago) => Number(pago.monto) > 0).map((pago) => ({ metodo: pago.metodo, monto: Number(pago.monto) }))
    try {
      const ventaId = await registerSale({
        cajaId: cajaActual.id,
        cantidadEnvases: envasesNumero,
        items: cart.map((item) => ({
          producto_id: item.productoId,
          presentacion_id: item.presentacionId,
          cantidad: item.cantidad,
          precio_unitario: item.precio,
        })),
        pagos: pagosValidos,
      })
      setReceipt({
        ventaId,
        fecha: new Date().toISOString(),
        lineas: cart.map((item) => ({ nombre: item.nombre, presentacion: item.presentacion, cantidad: item.cantidad, precio: item.precio })),
        envases: envasesNumero,
        descuento,
        subtotal,
        total,
        pagos: pagosValidos,
      })
      setCart([])
      setEnvases('0')
      setPagos([newPago()])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo registrar la venta. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="sale-layout">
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
        <div className="product-list" style={{ marginTop: 14 }}>
          {productosVisibles.map((producto) => (
            <ProductPicker
              key={producto.id}
              producto={producto}
              presentaciones={(inventario?.presentaciones ?? []).filter((presentacion) => presentacion.producto_id === producto.id && presentacion.activo)}
              onAdd={addToCart}
            />
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="carrito-title">
        <div className="panel-title">
          <h2 id="carrito-title">Carrito</h2>
        </div>
        {!cajaOperativa && (
          <p role="alert" className="form-error">
            No hay caja abierta. Ábrela en Caja y cierres para vender.
          </p>
        )}
        {cart.length === 0 ? (
          <p className="muted-note">Agrega productos desde el catálogo.</p>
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
                  <button type="button" className="ghost-btn" aria-label={`Quitar ${item.nombre}`} onClick={() => setCart((current) => current.filter((line) => line.key !== item.key))}>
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
      </section>
    </form>
  )
}

function ProductPicker({ producto, presentaciones, onAdd }: { producto: Producto; presentaciones: Presentacion[]; onAdd: (producto: Producto, presentacion: Presentacion, cantidad: number) => void }) {
  const [presentacionId, setPresentacionId] = useState(presentaciones[0]?.id ?? '')
  const [cantidad, setCantidad] = useState('1')
  const presentacion = presentaciones.find((item) => item.id === presentacionId) ?? presentaciones[0]
  const cantidadNumero = Number(cantidad)
  const valida = Number.isFinite(cantidadNumero) && cantidadNumero > 0

  if (!presentacion) {
    return (
      <article className="product-row">
        <h3>{producto.nombre}</h3>
        <p className="muted-note">Sin presentaciones activas.</p>
      </article>
    )
  }

  return (
    <article className="product-row">
      <h3>{producto.nombre}</h3>
      <div className="cart-controls" style={{ marginTop: 10 }}>
        <label className="form-field">
          Presentación
          <select className="eco-select" value={presentacion.id} onChange={(event) => setPresentacionId(event.target.value)}>
            {presentaciones.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre} · {formatCurrency(item.precio_venta)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Cantidad
          <input type="number" min="1" step="1" className="eco-input price-input" value={cantidad} onChange={(event) => setCantidad(event.target.value)} />
        </label>
        <button type="button" className="ghost-btn" disabled={!valida} onClick={() => onAdd(producto, presentacion, cantidadNumero)}>
          Agregar
        </button>
      </div>
    </article>
  )
}
