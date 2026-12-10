export const ESTADOS = ['Registrado', 'EnProceso', 'Enviado', 'Entregado', 'Cancelado'] as const
export type EstadoPedido = (typeof ESTADOS)[number]

export const ESTADO_LABEL: Record<EstadoPedido, string> = {
  Registrado: 'Registrado',
  EnProceso: 'En proceso',
  Enviado: 'Enviado',
  Entregado: 'Entregado',
  Cancelado: 'Cancelado',
}

export interface Pedido {
  id: number
  numeroPedido: string
  cliente: string
  fecha: string
  total: number
  estado: EstadoPedido
  createdAt: string
  createdBy: string | null
  updatedAt: string | null
  updatedBy: string | null
}

export interface PedidoInput {
  numeroPedido: string
  cliente: string
  fecha: string
  total: number
  estado: EstadoPedido
}

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface PedidoQuery {
  search?: string
  estado?: EstadoPedido | ''
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface PedidoResumen {
  total: number
  montoTotal: number
  porEstado: Partial<Record<EstadoPedido, number>>
}

export type Rol = 'Admin' | 'User'
export interface UserInfo { email: string; nombre: string; rol: Rol }
export interface LoginResponse { token: string; expiresIn: number; user: UserInfo }
