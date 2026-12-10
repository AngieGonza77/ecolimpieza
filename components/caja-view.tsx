'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { CircleDollarSign, ReceiptText, WalletCards } from 'lucide-react'
import { CajaCloseForm } from '@/components/caja-close-form'
import { CajaOpenForm } from '@/components/caja-open-form'
import { GastoList } from '@/components/gasto-list'
import { Metric } from '@/components/ui-pieces'
import { METODOS_DIGITALES, resumenCaja } from '@/lib/ecolimpieza/caja'
import { CAJA_KEY, fetchCajaData } from '@/lib/ecolimpieza/data'
import { reopenCaja } from '@/lib/ecolimpieza/mutations'
import type { CajaSesion, Profile } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

export function CajaView({ profile }: { profile: Profile }) {
  const { data, error } = useSWR(CAJA_KEY, fetchCajaData)
  const [reopenError, setReopenError] = useState('')
  const isJefa = profile.rol === 'jefa'

  if (error) {
    return (
      <section className="panel">
        <p role="alert" className="form-error">No pudimos cargar la caja. Intenta de nuevo.</p>
      </section>
    )
  }
  if (!data) {
    return (
      <section className="panel">
        <p className="muted-note">Cargando caja…</p>
      </section>
    )
  }

  const resumen = resumenCaja(data)
  if (!data.caja || !resumen) {
    return (
      <>
        <CajaOpenForm profileId={profile.id} />
        {isJefa && data.caja?.estado === 'cerrada_definitiva' && (
          <ReopenPanel caja={data.caja} error={reopenError} onReopen={async (caja: CajaSesion) => {
            setReopenError('')
            try {
              await reopenCaja({ cajaId: caja.id, motivo: 'Reapertura autorizada por jefa' })
            } catch {
              setReopenError('No se pudo reabrir la caja. Actualiza la página e intenta de nuevo.')
            }
          }} />
        )}
      </>
    )
  }

  const caja = data.caja
  return (
    <>
      <section className="cards" aria-label="Resumen de caja">
        <Metric
          icon={<WalletCards size={15} />}
          title="Apertura"
          value={formatCurrency(resumen.apertura)}
          note={`Caja del ${caja.fecha}`}
        />
        <Metric
          icon={<CircleDollarSign size={15} />}
          title="Ventas en efectivo"
          value={formatCurrency(resumen.efectivoVentas)}
          note={`${data.ventas.length} venta(s) en esta caja`}
        />
        <Metric
          icon={<ReceiptText size={15} />}
          title="Gastos de la caja"
          value={formatCurrency(resumen.efectivoGastos)}
          note={`${data.gastos.length} gasto(s) registrados`}
        />
        <Metric
          icon={<WalletCards size={15} />}
          title="Efectivo esperado"
          value={formatCurrency(resumen.efectivoEsperado)}
          note={caja.estado === 'cierre_informativo' ? 'Cierre informativo registrado' : 'Caja abierta'}
        />
      </section>

      <div className="grid-main">
        <section className="panel" aria-labelledby="digitales-title">
          <div className="panel-title">
            <h2 id="digitales-title">Cobros digitales</h2>
          </div>
          <ul className="activity-list">
            {METODOS_DIGITALES.map((metodo) => (
              <li key={metodo} className="activity-item">
                <b>{metodo}</b>
                <strong>{formatCurrency(resumen.digital[metodo])}</strong>
              </li>
            ))}
          </ul>
          <p className="muted-note" style={{ marginTop: 16 }}>
            Total vendido en esta caja: {formatCurrency(resumen.totalVentas)}
          </p>
        </section>

        <CajaCloseForm caja={caja} efectivoEsperado={resumen.efectivoEsperado} profileId={profile.id} />
      </div>

      <section className="panel" aria-labelledby="gastos-caja-title" style={{ marginTop: 20 }}>
        <div className="panel-title">
          <h2 id="gastos-caja-title">Gastos de la caja</h2>
        </div>
        <GastoList gastos={data.gastos} isJefa={isJefa} />
      </section>
    </>
  )
}

function ReopenPanel({ caja, error, onReopen }: { caja: CajaSesion; error: string; onReopen: (caja: CajaSesion) => Promise<void> }) {
  const [saving, setSaving] = useState(false)

  async function handleReopen() {
    setSaving(true)
    await onReopen(caja)
    setSaving(false)
  }

  return (
    <section className="panel form-panel" aria-labelledby="reabrir-title">
      <div className="panel-title">
        <h2 id="reabrir-title">Caja cerrada del {caja.fecha}</h2>
      </div>
      <p className="muted-note">Como jefa puedes reabrirla. La acción quedará registrada en auditoría.</p>
      <div className="form-actions">
        <button type="button" className="ghost-btn" disabled={saving} onClick={handleReopen}>
          {saving ? 'Reabriendo…' : 'Reabrir caja'}
        </button>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}
