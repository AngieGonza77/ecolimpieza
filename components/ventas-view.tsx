'use client'

import useSWR from 'swr'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { VENTAS_KEY, fetchVentasData } from '@/lib/ecolimpieza/data'
import type { Profile } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

export function VentasView({ profile }: { profile: Profile }) {
  const isJefa = profile.rol === 'jefa'
  const { data, error } = useSWR(`${VENTAS_KEY}:${profile.id}`, () => fetchVentasData(profile.id, isJefa))

  return (
    <section className="panel" aria-labelledby="mis-ventas-title">
      <div className="panel-title">
        <h2 id="mis-ventas-title">{isJefa ? 'Ventas registradas' : 'Mis ventas'}</h2>
        {data && <span>{data.ventas.length} ventas</span>}
      </div>
      {error && (
        <p role="alert" className="form-error">
          No pudimos cargar las ventas. Intenta de nuevo.
        </p>
      )}
      {!data && !error && <p className="muted-note">Cargando ventas…</p>}
      {data && data.ventas.length === 0 && <p className="muted-note">Aún no hay ventas registradas.</p>}
      {data && data.ventas.length > 0 && (
        <ul className="activity-list">
          {data.ventas.map((venta) => (
            <li key={venta.id} className="activity-item">
              <div>
                <b>
                  Venta #{venta.numero_venta}
                  {isJefa && data.nombres[venta.vendedora_id] ? ` · ${data.nombres[venta.vendedora_id]}` : ''}
                </b>
                <small>
                  {formatActivityDate(venta.created_at)}
                  {venta.cantidad_envases > 0 ? ` · ${venta.cantidad_envases} envase(s) devuelto(s)` : ''}
                </small>
              </div>
              <strong>{formatCurrency(venta.total)}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
