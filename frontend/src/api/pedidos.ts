import { apiFetch } from './client'
import type { PagedResult, Pedido, PedidoInput, PedidoQuery, PedidoResumen } from './types'

function toQueryString(q: PedidoQuery) {
  const params = new URLSearchParams()
  Object.entries(q).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  })
  const s = params.toString()
  return s ? `?${s}` : ''
}

export const pedidosApi = {
  list: (q: PedidoQuery, signal?: AbortSignal) =>
    apiFetch<PagedResult<Pedido>>(`/api/pedidos${toQueryString(q)}`, { signal }),
  resumen: (signal?: AbortSignal) => apiFetch<PedidoResumen>('/api/pedidos/resumen', { signal }),
  get: (id: number, signal?: AbortSignal) => apiFetch<Pedido>(`/api/pedidos/${id}`, { signal }),
  create: (data: PedidoInput) => apiFetch<Pedido>('/api/pedidos', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: PedidoInput) =>
    apiFetch<Pedido>(`/api/pedidos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) => apiFetch<void>(`/api/pedidos/${id}`, { method: 'DELETE' }),
}
