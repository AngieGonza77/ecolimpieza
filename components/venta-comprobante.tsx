'use client'

import useSWR from 'swr'
import { fetchVentaDetalle, type VentaDetalle } from '@/lib/ecolimpieza/venta-detalle'
import { formatCurrency, formatQuantity } from '@/lib/ecolimpieza/units'

const ticketDateFormat = new Intl.DateTimeFormat('es', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function VentaComprobante({ detalle }: { detalle: VentaDetalle }) {
  return (
    <article className="ticket ticket-print" aria-label={`Comprobante de venta ${detalle.numero}`}>
      <header className="ticket-header">
        <strong className="ticket-title">{detalle.negocio}</strong>
        <p>Comprobante de Venta #{detalle.numero}</p>
        <p>{ticketDateFormat.format(new Date(detalle.fecha))}</p>
        <p>Vendedora: {detalle.vendedora}</p>
      </header>
      <div className="ticket-rule" />
      <ul className="ticket-lines">
        {detalle.lineas.map((linea, index) => (
          <li key={index} className="ticket-row">
            <span className="ticket-item">
              {formatQuantity(linea.cantidad)} x {linea.nombre} - {linea.presentacion}
            </span>
            <span>{formatCurrency(linea.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="ticket-rule" />
      <p className="ticket-row">
        <span>Subtotal</span>
        <span>{formatCurrency(detalle.subtotal)}</span>
      </p>
      {detalle.descuento > 0 && (
        <p className="ticket-row">
          <span>Descuento envases ({detalle.envases})</span>
          <span>−{formatCurrency(detalle.descuento)}</span>
        </p>
      )}
      <p className="ticket-row ticket-total">
        <span>TOTAL</span>
        <span>{formatCurrency(detalle.total)}</span>
      </p>
      <div className="ticket-rule" />
      <p>Pagos recibidos:</p>
      {detalle.pagos.map((pago, index) => (
        <p key={index} className="ticket-row">
          <span>{pago.metodo}</span>
          <span>{formatCurrency(pago.monto)}</span>
        </p>
      ))}
      <p className="ticket-footer">¡Gracias por su compra!</p>
    </article>
  )
}

export function VentaComprobanteById({ ventaId, onNewSale }: { ventaId: string; onNewSale?: () => void }) {
  const { data, error } = useSWR(`ecolimpieza:venta:${ventaId}`, () => fetchVentaDetalle(ventaId))

  if (error) {
    return (
      <p role="alert" className="form-error">
        No pudimos cargar el comprobante. Intenta de nuevo.
      </p>
    )
  }
  if (!data) return <p className="muted-note">Cargando comprobante…</p>

  return (
    <div className="receipt">
      <VentaComprobante detalle={data} />
      <div className="form-actions no-print">
        <button type="button" className="ghost-btn" onClick={() => window.print()}>
          Imprimir comprobante (58mm)
        </button>
        {onNewSale && (
          <button type="button" className="primary-btn" onClick={onNewSale}>
            Iniciar nueva venta
          </button>
        )}
      </div>
    </div>
  )
}
