'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Download } from 'lucide-react'
import { INFORME_KEY, fetchInforme, type InformeData } from '@/lib/ecolimpieza/admin-data'
import { METODOS_DIGITALES } from '@/lib/ecolimpieza/caja'
import { formatCurrency, formatQuantity } from '@/lib/ecolimpieza/units'

function todayIso(): string {
  const today = new Date()
  const offset = today.getTimezoneOffset() * 60000
  return new Date(today.getTime() - offset).toISOString().slice(0, 10)
}

function firstDayOfMonthIso(): string {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function summarize(data: InformeData) {
  const totalVendido = sum(data.ventas.map((venta) => venta.total))
  const totalGastos = sum(data.gastos)
  const porMetodo: Record<string, number> = { Efectivo: 0 }
  for (const metodo of METODOS_DIGITALES) porMetodo[metodo] = 0
  for (const pago of data.pagos) porMetodo[pago.metodo] = (porMetodo[pago.metodo] ?? 0) + pago.monto

  const porVendedora = new Map<string, number>()
  for (const venta of data.ventas) {
    const nombre = data.nombres[venta.vendedora_id] ?? 'Sin nombre'
    porVendedora.set(nombre, (porVendedora.get(nombre) ?? 0) + venta.total)
  }

  const porProducto = new Map<string, { cantidad: number; subtotal: number }>()
  for (const detalle of data.detalles) {
    const actual = porProducto.get(detalle.producto_id) ?? { cantidad: 0, subtotal: 0 }
    porProducto.set(detalle.producto_id, { cantidad: actual.cantidad + detalle.cantidad, subtotal: actual.subtotal + detalle.subtotal })
  }

  return {
    totalVendido,
    totalGastos,
    numVentas: data.ventas.length,
    ticketPromedio: data.ventas.length ? totalVendido / data.ventas.length : 0,
    porMetodo,
    porVendedora: [...porVendedora.entries()].sort((a, b) => b[1] - a[1]),
    topProductos: [...porProducto.entries()]
      .map(([id, valores]) => ({ nombre: data.productos[id] ?? 'Producto eliminado', ...valores }))
      .sort((a, b) => b.subtotal - a.subtotal)
      .slice(0, 10),
  }
}

function csvCell(value: string | number): string {
  const text = String(value)
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function downloadCsv(data: InformeData, desde: string, hasta: string) {
  const header = ['numero_venta', 'fecha', 'vendedora', 'total', 'envases_devueltos', 'descuento_envases']
  const rows = data.ventas.map((venta) => [
    venta.numero_venta,
    new Date(venta.created_at).toISOString(),
    data.nombres[venta.vendedora_id] ?? '',
    venta.total,
    venta.cantidad_envases,
    venta.descuento_envases,
  ])
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `ventas_${desde}_a_${hasta}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function InformesView() {
  const [desde, setDesde] = useState(firstDayOfMonthIso)
  const [hasta, setHasta] = useState(todayIso)
  const rangoValido = desde !== '' && hasta !== '' && desde <= hasta
  const { data, error } = useSWR(rangoValido ? `${INFORME_KEY}:${desde}:${hasta}` : null, () => fetchInforme(desde, hasta))

  return (
    <>
      <section className="panel inventory-toolbar" aria-label="Filtros de informe">
        <div className="toolbar-actions">
          <label className="form-field">
            Desde
            <input type="date" className="eco-input" value={desde} onChange={(event) => setDesde(event.target.value)} />
          </label>
          <label className="form-field">
            Hasta
            <input type="date" className="eco-input" value={hasta} onChange={(event) => setHasta(event.target.value)} />
          </label>
        </div>
        {data && (
          <button type="button" className="ghost-btn" onClick={() => downloadCsv(data, desde, hasta)}>
            <Download size={14} /> Exportar CSV
          </button>
        )}
      </section>

      {!rangoValido && (
        <p role="alert" className="form-error">
          La fecha de inicio debe ser anterior o igual a la de fin.
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          No pudimos cargar el informe. Intenta de nuevo.
        </p>
      )}
      {rangoValido && !data && !error && <p className="muted-note">Cargando informe…</p>}

      {data && <ReportBody data={data} />}
    </>
  )
}

function ReportBody({ data }: { data: InformeData }) {
  const resumen = summarize(data)
  return (
    <>
      <section className="cards" aria-label="Resumen del periodo">
        <article className="metric">
          <div className="metric-head">
            <span>Total vendido</span>
          </div>
          <div className="metric-value">{formatCurrency(resumen.totalVendido)}</div>
          <div className="metric-note">{resumen.numVentas} venta(s)</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Ticket promedio</span>
          </div>
          <div className="metric-value">{formatCurrency(resumen.ticketPromedio)}</div>
          <div className="metric-note">Promedio por venta</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Gastos</span>
          </div>
          <div className="metric-value">{formatCurrency(resumen.totalGastos)}</div>
          <div className="metric-note">Gastos del periodo</div>
        </article>
      </section>

      <div className="grid-main">
        <section className="panel" aria-labelledby="metodos-title">
          <div className="panel-title">
            <h2 id="metodos-title">Por método de pago</h2>
          </div>
          <ul className="activity-list">
            {Object.entries(resumen.porMetodo).map(([metodo, monto]) => (
              <li key={metodo} className="activity-item">
                <b>{metodo}</b>
                <strong>{formatCurrency(monto)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-labelledby="vendedoras-title">
          <div className="panel-title">
            <h2 id="vendedoras-title">Ventas por vendedora</h2>
          </div>
          {resumen.porVendedora.length === 0 ? (
            <p className="muted-note">No hay ventas en el periodo.</p>
          ) : (
            <ul className="activity-list">
              {resumen.porVendedora.map(([nombre, monto]) => (
                <li key={nombre} className="activity-item">
                  <b>{nombre}</b>
                  <strong>{formatCurrency(monto)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="productos-title" style={{ marginTop: 20 }}>
        <div className="panel-title">
          <h2 id="productos-title">Productos más vendidos</h2>
        </div>
        {resumen.topProductos.length === 0 ? (
          <p className="muted-note">No hay productos vendidos en el periodo.</p>
        ) : (
          <ul className="activity-list">
            {resumen.topProductos.map((producto) => (
              <li key={producto.nombre} className="activity-item">
                <div>
                  <b>{producto.nombre}</b>
                  <small>{formatQuantity(producto.cantidad)} unidades de base vendidas</small>
                </div>
                <strong>{formatCurrency(producto.subtotal)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
