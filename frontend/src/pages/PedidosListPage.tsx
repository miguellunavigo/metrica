import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { pedidosApi } from '../api/pedidos'
import { ESTADOS, ESTADO_LABEL, type EstadoPedido, type PagedResult, type Pedido, type PedidoResumen } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ESTADO_DOT, EstadoBadge } from '../components/EstadoBadge'
import { Pagination } from '../components/Pagination'
import { useToast } from '../components/Toast'
import { useDebounce } from '../hooks/useDebounce'
import { formatDate, formatMoney } from '../lib/format'

type SortKey = 'numeroPedido' | 'cliente' | 'fecha' | 'total' | 'estado'
const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: 'numeroPedido', label: 'N° Pedido' },
  { key: 'cliente', label: 'Cliente' },
  { key: 'fecha', label: 'Fecha' },
  { key: 'total', label: 'Total', className: 'text-right' },
  { key: 'estado', label: 'Estado' },
]

export function PedidosListPage() {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const highlightId = (location.state as { highlightId?: number } | null)?.highlightId
  const searchRef = useRef<HTMLInputElement>(null)

  const [params, setParams] = useSearchParams()
  const estado = (params.get('estado') ?? '') as EstadoPedido | ''
  const sortBy = (params.get('sortBy') ?? 'fecha') as SortKey
  const sortDir = (params.get('sortDir') ?? 'desc') as 'asc' | 'desc'
  const page = Number(params.get('page') ?? 1)
  const pageSize = Number(params.get('pageSize') ?? 10)
  const [search, setSearch] = useState(params.get('search') ?? '')
  const debouncedSearch = useDebounce(search)

  const [data, setData] = useState<PagedResult<Pedido> | null>(null)
  const [resumen, setResumen] = useState<PedidoResumen | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Pedido | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const update = useCallback((patch: Record<string, string | number | null>, resetPage = true) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(patch).forEach(([k, v]) => (v === null || v === '' ? next.delete(k) : next.set(k, String(v))))
      if (resetPage) next.delete('page')
      return next
    }, { replace: true })
  }, [setParams])

  useEffect(() => {
    if ((params.get('search') ?? '') !== debouncedSearch) update({ search: debouncedSearch })
  }, [debouncedSearch, params, update])

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    Promise.all([
      pedidosApi.list({ search: params.get('search') ?? '', estado, sortBy, sortDir, page, pageSize }, ctrl.signal),
      pedidosApi.resumen(ctrl.signal),
    ])
      .then(([list, res]) => {
        setData(list)
        setResumen(res)
        if (list.page > 1 && list.items.length === 0) update({ page: list.totalPages || 1 }, false)
      })
      .catch((e) => { if (e.name !== 'AbortError') setError(e instanceof ApiError ? e.message : 'Error al cargar pedidos') })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false) })
    return () => ctrl.abort()
  }, [params, estado, sortBy, sortDir, page, pageSize, reloadKey, update])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key.toLowerCase() === 'n') navigate('/pedidos/nuevo')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const toggleSort = (key: SortKey) =>
    update({ sortBy: key, sortDir: sortBy === key && sortDir === 'asc' ? 'desc' : 'asc' })

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await pedidosApi.remove(toDelete.id)
      toast.success(`Pedido ${toDelete.numeroPedido} eliminado.`)
      setToDelete(null)
      setReloadKey((k) => k + 1)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'No se pudo eliminar el pedido.')
    } finally {
      setDeleting(false)
    }
  }

  const hasFilters = !!(params.get('search') || estado)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-sm text-slate-500">Administre los pedidos registrados en el sistema.</p>
        </div>
        <Link to="/pedidos/nuevo" className="btn-primary" title="Atajo: N">➕ Nuevo pedido</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Resumen">
        <button onClick={() => update({ estado: null })}
          className={`card p-4 text-left transition hover:border-indigo-300 ${!estado ? 'ring-2 ring-indigo-500' : ''}`}>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Total</div>
          <div className="mt-1 text-2xl font-bold">{resumen?.total ?? '—'}</div>
          <div className="truncate text-xs text-slate-500">{resumen ? formatMoney(resumen.montoTotal) : ' '}</div>
        </button>
        {ESTADOS.map((e) => (
          <button key={e} onClick={() => update({ estado: estado === e ? null : e })}
            className={`card p-4 text-left transition hover:border-indigo-300 ${estado === e ? 'ring-2 ring-indigo-500' : ''}`}>
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              <span className={`h-2 w-2 rounded-full ${ESTADO_DOT[e]}`} />{ESTADO_LABEL[e]}
            </div>
            <div className="mt-1 text-2xl font-bold">{resumen ? resumen.porEstado[e] ?? 0 : '—'}</div>
          </button>
        ))}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">🔍</span>
            <input ref={searchRef} className="input pl-9" placeholder="Buscar por número o cliente…  (atajo: /)"
              value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar" />
          </div>
          <select className="input sm:w-48" value={estado} onChange={(e) => update({ estado: e.target.value })} aria-label="Filtrar por estado">
            <option value="">Todos los estados</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{ESTADO_LABEL[e]}</option>)}
          </select>
          {hasFilters && (
            <button className="btn-ghost" onClick={() => { setSearch(''); update({ search: null, estado: null }) }}>Limpiar filtros</button>
          )}
        </div>

        {error ? (
          <div className="p-10 text-center">
            <p className="text-rose-600">{error}</p>
            <button className="btn-secondary mt-4" onClick={() => setReloadKey((k) => k + 1)}>Reintentar</button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50">
                  <tr>
                    {COLUMNS.map((c) => (
                      <th key={c.key} className={`px-4 py-3 font-medium ${c.className ?? ''}`}
                        aria-sort={sortBy === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                        <button className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200" onClick={() => toggleSort(c.key)}>
                          {c.label}
                          <span className={sortBy === c.key ? 'text-indigo-600' : 'opacity-30'}>{sortBy === c.key && sortDir === 'asc' ? '▲' : '▼'}</span>
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className={`divide-y divide-slate-100 dark:divide-slate-800 ${loading && data ? 'opacity-50' : ''}`}>
                  {loading && !data
                    ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>{Array.from({ length: 6 }).map((__, j) => (
                        <td key={j} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></td>
                      ))}</tr>
                    ))
                    : data?.items.map((p) => (
                      <tr key={p.id} className={`transition hover:bg-slate-50 dark:hover:bg-slate-800/40 ${p.id === highlightId ? 'bg-indigo-50 dark:bg-indigo-950/40' : ''}`}>
                        <td className="px-4 py-3 font-mono font-medium">{p.numeroPedido}</td>
                        <td className="px-4 py-3">{p.cliente}</td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(p.fecha)}</td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums">{formatMoney(p.total)}</td>
                        <td className="px-4 py-3"><EstadoBadge estado={p.estado} /></td>
                        <td className="px-4 py-3 text-right">
                          <RowActions pedido={p} isAdmin={isAdmin} onDelete={setToDelete} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
              {data?.items.map((p) => (
                <li key={p.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold">{p.numeroPedido}</span>
                    <EstadoBadge estado={p.estado} />
                  </div>
                  <div className="text-sm">{p.cliente}</div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">{formatDate(p.fecha)}</span>
                    <span className="font-semibold">{formatMoney(p.total)}</span>
                  </div>
                  <div className="flex justify-end"><RowActions pedido={p} isAdmin={isAdmin} onDelete={setToDelete} /></div>
                </li>
              ))}
            </ul>

            {data && data.items.length === 0 && !loading && (
              <div className="p-12 text-center">
                <div className="text-4xl">🗂️</div>
                <p className="mt-2 font-medium">{hasFilters ? 'No hay pedidos que coincidan con los filtros.' : 'Aún no hay pedidos registrados.'}</p>
                {!hasFilters && <Link to="/pedidos/nuevo" className="btn-primary mt-4">Crear el primer pedido</Link>}
              </div>
            )}

            {data && data.totalCount > 0 && (
              <Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} pageSize={data.pageSize}
                onPageChange={(p) => update({ page: p }, false)} onPageSizeChange={(s) => update({ pageSize: s })} />
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar pedido"
        message={<>¿Seguro que desea eliminar el pedido <b>{toDelete?.numeroPedido}</b> de <b>{toDelete?.cliente}</b>? Dejará de mostrarse en el listado.</>}
        confirmText="Eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

function RowActions({ pedido, isAdmin, onDelete }: { pedido: Pedido; isAdmin: boolean; onDelete: (p: Pedido) => void }) {
  return (
    <div className="inline-flex gap-1">
      <Link to={`/pedidos/${pedido.id}/editar`} className="btn-ghost text-indigo-600 dark:text-indigo-400" aria-label={`Editar ${pedido.numeroPedido}`}>✏️ Editar</Link>
      <button className="btn-ghost text-rose-600 disabled:opacity-40" disabled={!isAdmin}
        title={isAdmin ? 'Eliminar' : 'Solo un administrador puede eliminar pedidos'}
        onClick={() => onDelete(pedido)} aria-label={`Eliminar ${pedido.numeroPedido}`}>🗑️ Eliminar</button>
    </div>
  )
}
