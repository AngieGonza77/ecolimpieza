import type { CajaSesion, Gasto } from './types'

export const METODOS_DIGITALES = ['Nequi', 'Daviplata', 'Bancolombia'] as const
export type MetodoDigital = (typeof METODOS_DIGITALES)[number]
export type MetodoPago = 'Efectivo' | MetodoDigital

export type VentaCaja = { id: string; total: number }
export type PagoVenta = { venta_id: string; metodo: MetodoPago; monto: number }
export type CajaData = { caja: CajaSesion | null; ventas: VentaCaja[]; pagos: PagoVenta[]; gastos: Gasto[] }

export type ResumenCaja = {
  apertura: number
  efectivoVentas: number
  efectivoGastos: number
  efectivoEsperado: number
  digital: Record<MetodoDigital, number>
  totalVentas: number
}

export function isCajaOperational(caja: CajaSesion | null): caja is CajaSesion {
  return caja !== null && caja.estado !== 'cerrada_definitiva'
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function resumenCaja(data: CajaData): ResumenCaja | null {
  if (!isCajaOperational(data.caja)) return null

  const apertura = data.caja.monto_apertura
  const efectivoVentas = sum(data.pagos.filter((pago) => pago.metodo === 'Efectivo').map((pago) => pago.monto))
  const efectivoGastos = sum(data.gastos.map((gasto) => gasto.valor))
  const digital = Object.fromEntries(
    METODOS_DIGITALES.map((metodo) => [metodo, sum(data.pagos.filter((pago) => pago.metodo === metodo).map((pago) => pago.monto))]),
  ) as Record<MetodoDigital, number>

  return {
    apertura,
    efectivoVentas,
    efectivoGastos,
    efectivoEsperado: apertura + efectivoVentas - efectivoGastos,
    digital,
    totalVentas: sum(data.ventas.map((venta) => venta.total)),
  }
}
