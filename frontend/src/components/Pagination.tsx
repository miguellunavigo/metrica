interface Props {
  page: number
  totalPages: number
  totalCount: number
  pageSize: number
  onPageChange: (p: number) => void
  onPageSizeChange: (s: number) => void
}

export function Pagination({ page, totalPages, totalCount, pageSize, onPageChange, onPageSizeChange }: Props) {
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, totalCount)
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm sm:flex-row dark:border-slate-800">
      <div className="flex items-center gap-2 text-slate-500">
        <span>Mostrando <b className="text-slate-700 dark:text-slate-300">{from}–{to}</b> de <b className="text-slate-700 dark:text-slate-300">{totalCount}</b></span>
        <select className="input w-auto py-1" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} aria-label="Pedidos por página">
          {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} / pág.</option>)}
        </select>
      </div>
      <div className="flex items-center gap-1">
        <button className="btn-secondary px-3 py-1.5" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>‹ Anterior</button>
        <span className="px-3 text-slate-500">Pág. {page} de {Math.max(1, totalPages)}</span>
        <button className="btn-secondary px-3 py-1.5" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Siguiente ›</button>
      </div>
    </div>
  )
}
