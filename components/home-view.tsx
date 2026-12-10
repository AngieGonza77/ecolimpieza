'use client'

import useSWR from 'swr'
import { Box, Calculator, CircleDollarSign, Package, ReceiptText, ShoppingCart, Sparkles, WalletCards } from 'lucide-react'
import { Metric, Quick } from '@/components/ui-pieces'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { resumenCaja } from '@/lib/ecolimpieza/caja'
import { CAJA_KEY, HOME_KEY, fetchCajaData, fetchHomeData } from '@/lib/ecolimpieza/data'
import { formatCurrency, stockStatus } from '@/lib/ecolimpieza/units'

type ActivityItem = { id: string; titulo: string; monto: string; at: string }

export function HomeView({ onNavigate }: { onNavigate: (section: string) => void }) {
  const { data, error } = useSWR(HOME_KEY, fetchHomeData)
  const { data: cajaData } = useSWR(CAJA_KEY, fetchCajaData)
  const resumen = cajaData ? resumenCaja(cajaData) : null
  const fallbackNote = error ? 'No pudimos cargar este dato' : 'Cargando…'

  const ventasHoy = data?.ventasHoy ?? []
  const gastosHoy = data?.gastosHoy ?? []
  const ventasTotal = ventasHoy.reduce((total, venta) => total + venta.total, 0)
  const gastosTotal = gastosHoy.reduce((total, gasto) => total + gasto.valor, 0)
  const productosEnAlerta = (data?.productos ?? []).filter((producto) => stockStatus(producto) !== 'ok').length

  const actividad: ActivityItem[] = data
    ? [
        ...data.ultimasVentas.map((venta) => ({
          id: `venta-${venta.id}`,
          titulo: `Venta #${venta.numero_venta}`,
          monto: formatCurrency(venta.total),
          at: venta.created_at,
        })),
        ...data.ultimosGastos.map((gasto) => ({
          id: `gasto-${gasto.id}`,
          titulo: `Gasto: ${gasto.concepto}`,
          monto: `−${formatCurrency(gasto.valor)}`,
          at: gasto.created_at,
        })),
      ]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 6)
    : []

  return (
    <>
      <section className="cards">
        <Metric
          icon={<CircleDollarSign size={15} />}
          title="Ventas del día"
          value={data ? formatCurrency(ventasTotal) : '—'}
          note={data ? (ventasHoy.length ? `${ventasHoy.length} venta(s) registrada(s) hoy` : 'Aún no hay ventas registradas') : fallbackNote}
        />
        <Metric
          icon={<ReceiptText size={15} />}
          title="Gastos del día"
          value={data ? formatCurrency(gastosTotal) : '—'}
          note={data ? (gastosHoy.length ? `${gastosHoy.length} gasto(s) registrado(s) hoy` : 'Aún no hay gastos registrados') : fallbackNote}
        />
        <Metric
          icon={<WalletCards size={15} />}
          title="Total en efectivo"
          value={resumen ? formatCurrency(resumen.efectivoEsperado) : '—'}
          note={cajaData ? (resumen ? 'Efectivo esperado en caja' : 'No hay caja abierta') : fallbackNote}
        />
        <Metric
          icon={<Package size={15} />}
          title="Bajo inventario"
          value={data ? String(productosEnAlerta) : '—'}
          note={data ? (productosEnAlerta ? 'Productos con stock bajo o agotado' : 'Sin alertas de stock') : fallbackNote}
        />
      </section>

      <div className="grid-main">
        <section className="panel" aria-labelledby="actividad-title">
          <div className="panel-title">
            <h2 id="actividad-title">Actividad reciente</h2>
          </div>
          {!data && !error && <p className="muted-note">Cargando movimientos…</p>}
          {error && <p role="alert" className="form-error">No pudimos cargar la actividad.</p>}
          {data && actividad.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <Sparkles size={20} />
              </div>
              <h3>Tu actividad aparecerá aquí</h3>
              <p>Cuando registres ventas o gastos, podrás consultar el movimiento de tu negocio.</p>
            </div>
          )}
          {actividad.length > 0 && (
            <ul className="activity-list">
              {actividad.map((item) => (
                <li key={item.id} className="activity-item">
                  <div>
                    <b>{item.titulo}</b>
                    <small>{formatActivityDate(item.at)}</small>
                  </div>
                  <strong>{item.monto}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="accesos-title">
          <div className="panel-title">
            <h2 id="accesos-title">Accesos rápidos</h2>
          </div>
          <div className="quick-list">
            <Quick icon={<ShoppingCart size={16} />} title="Registrar nueva venta" sub="Crea tu primera venta" onClick={() => onNavigate('Nueva venta')} />
            <Quick icon={<Calculator size={16} />} title="Registrar un gasto" sub="Mantén tu caja al día" onClick={() => onNavigate('Registrar gasto')} />
            <Quick icon={<Box size={16} />} title="Configurar inventario" sub="Añade tus productos" onClick={() => onNavigate('Productos e inventario')} />
          </div>
        </section>
      </div>
    </>
  )
}
