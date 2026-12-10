'use client'

import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { formatCurrency, formatQuantity } from '@/lib/ecolimpieza/units'

export type ReceiptLine = { nombre: string; presentacion: string; cantidad: number; precio: number }
export type Receipt = {
  ventaId: string
  fecha: string
  lineas: ReceiptLine[]
  envases: number
  descuento: number
  subtotal: number
  total: number
  pagos: { metodo: string; monto: number }[]
}

export function VentaComprobante({ receipt, onNewSale }: { receipt: Receipt; onNewSale: () => void }) {
  return (
    <section className="panel receipt" aria-labelledby="comprobante-title">
      <div className="panel-title">
        <h2 id="comprobante-title">Venta registrada</h2>
        <span>{formatActivityDate(receipt.fecha)}</span>
      </div>
      <ul className="activity-list">
        {receipt.lineas.map((linea, index) => (
          <li key={index} className="activity-item">
            <div>
              <b>{linea.nombre}</b>
              <small>
                {linea.presentacion} × {formatQuantity(linea.cantidad)} · {formatCurrency(linea.precio)} c/u
              </small>
            </div>
            <strong>{formatCurrency(linea.cantidad * linea.precio)}</strong>
          </li>
        ))}
      </ul>
      <div className="receipt-totals">
        <p>
          <span>Subtotal</span>
          <strong>{formatCurrency(receipt.subtotal)}</strong>
        </p>
        <p>
          <span>Envases devueltos ({receipt.envases})</span>
          <strong>−{formatCurrency(receipt.descuento)}</strong>
        </p>
        <p className="receipt-total">
          <span>Total</span>
          <strong>{formatCurrency(receipt.total)}</strong>
        </p>
      </div>
      <ul className="activity-list">
        {receipt.pagos.map((pago, index) => (
          <li key={index} className="activity-item">
            <span>{pago.metodo}</span>
            <strong>{formatCurrency(pago.monto)}</strong>
          </li>
        ))}
      </ul>
      <p className="muted-note">Comprobante {receipt.ventaId.slice(0, 8)}</p>
      <div className="form-actions">
        <button type="button" className="ghost-btn" onClick={() => window.print()}>
          Imprimir comprobante
        </button>
        <button type="button" className="primary-btn" onClick={onNewSale}>
          Iniciar nueva venta
        </button>
      </div>
    </section>
  )
}
