'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Download } from 'lucide-react'
import { INFORME_KEY, fetchInforme, type InformeData } from '@/lib/ecolimpieza/admin-data'
import { METODOS_DIGITALES } from '@/lib/ecolimpieza/caja'
import { formatCurrency, formatQuantity } from '@/lib/ecolimpieza/units'

const METODOS_REPORTE = ['Efectivo', ...METODOS_DIGITALES] as const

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
  const totalGastos = sum(data.gastos.map((gasto) => gasto.valor))
  const porMetodo = Object.fromEntries(
    METODOS_REPORTE.map((metodo) => [metodo, sum(data.pagos.filter((pago) => pago.metodo === metodo).map((pago) => pago.monto))]),
  ) as Record<(typeof METODOS_REPORTE)[number], number>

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
    balanceNeto: totalVendido - totalGastos,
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

type CsvValue = string | number

function csvCell(value: CsvValue): string {
  const text = String(value)
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function buildCsv(data: InformeData, desde: string, hasta: string): string {
  const resumen = summarize(data)
  const filas: CsvValue[][] = []
  const fecha = (iso: string) => new Date(iso).toLocaleString('es-CO')

  filas.push([`Informe Ecolimpieza del ${desde} al ${hasta}`])
  filas.push([])

  filas.push(['DETALLE DE VENTAS'])
  filas.push(['Fecha', '# Venta', 'Vendedora', 'Productos vendidos', 'Envases devueltos', 'Descuento', 'Total', 'Métodos de pago'])
  for (const venta of data.ventas) {
    const productos = data.detalles
      .filter((detalle) => detalle.venta_id === venta.id)
      .map((detalle) => `${formatQuantity(detalle.cantidad)} x ${data.productos[detalle.producto_id] ?? 'Producto'}`)
      .join(' | ')
    const pagos = data.pagos
      .filter((pago) => pago.venta_id === venta.id)
      .map((pago) => `${pago.metodo}: ${pago.monto}`)
      .join(' | ')
    filas.push([
      fecha(venta.created_at),
      venta.numero_venta,
      data.nombres[venta.vendedora_id] ?? '',
      productos,
      venta.cantidad_envases,
      venta.descuento_envases,
      venta.total,
      pagos,
    ])
  }
  filas.push([])

  filas.push(['DETALLE DE GASTOS'])
  filas.push(['Fecha', 'Concepto', 'Autorizado por', 'Valor'])
  for (const gasto of data.gastos) {
    filas.push([fecha(gasto.created_at), gasto.concepto, gasto.autorizado_por, gasto.valor])
  }
  filas.push([])

  filas.push(['RESUMEN'])
  filas.push(['Total vendido', resumen.totalVendido])
  filas.push(['Total gastos', resumen.totalGastos])
  filas.push(['Balance neto', resumen.balanceNeto])
  filas.push(['Total Efectivo', resumen.porMetodo.Efectivo])
  filas.push(['Total Nequi', resumen.porMetodo.Nequi])
  filas.push(['Total Daviplata', resumen.porMetodo.Daviplata])
  filas.push(['Total Bancolombia', resumen.porMetodo.Bancolombia])

  const bom = '\uFEFF'
  return bom + filas.map((fila) => fila.map(csvCell).join(';')).join('\r\n')
}

function downloadCsv(data: InformeData, desde: string, hasta: string) {
  const url = URL.createObjectURL(new Blob([buildCsv(data, desde, hasta)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `informe_ecolimpieza_${desde}_a_${hasta}.csv`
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
            <Download size={14} /> Exportar informe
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
          <div className="metric-note">Balance neto {formatCurrency(resumen.balanceNeto)}</div>
        </article>
      </section>

      <div className="grid-main">
        <section className="panel" aria-labelledby="metodos-title">
          <div className="panel-title">
            <h2 id="metodos-title">Por método de pago</h2>
          </div>
          <ul className="activity-list">
            {METODOS_REPORTE.map((metodo) => (
              <li key={metodo} className="activity-item">
                <b>{metodo}</b>
                <strong>{formatCurrency(resumen.porMetodo[metodo])}</strong>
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
                  <small>{formatQuantity(producto.cantidad)} unidades vendidas</small>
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
