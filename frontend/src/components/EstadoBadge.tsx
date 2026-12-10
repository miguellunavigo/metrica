import { ESTADO_LABEL, type EstadoPedido } from '../api/types'

export const ESTADO_STYLES: Record<EstadoPedido, string> = {
  Registrado: 'bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  EnProceso: 'bg-amber-50 text-amber-700 ring-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800',
  Enviado: 'bg-sky-50 text-sky-700 ring-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-800',
  Entregado: 'bg-emerald-50 text-emerald-700 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800',
  Cancelado: 'bg-rose-50 text-rose-700 ring-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800',
}

export const ESTADO_DOT: Record<EstadoPedido, string> = {
  Registrado: 'bg-slate-400', EnProceso: 'bg-amber-500', Enviado: 'bg-sky-500', Entregado: 'bg-emerald-500', Cancelado: 'bg-rose-500',
}

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ESTADO_STYLES[estado]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ESTADO_DOT[estado]}`} />
      {ESTADO_LABEL[estado]}
    </span>
  )
}
