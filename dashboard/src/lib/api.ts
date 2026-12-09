const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'
const TOKEN_KEY = 'campus-find.admin-token'

export type Role = 'STUDENT' | 'STAFF' | 'ADMIN'

export interface User {
  id: string
  email: string
  name: string
  role: Role
}

export interface Location {
  id: string
  name: string
  description: string | null
  category: string
  building: string | null
  floor: string | null
  latitude: number | null
  longitude: number | null
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Calls the shared backend. Adds the auth token and throws ApiError on non-2xx responses. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`)
  return data as T
}

export interface QrCode {
  id: string
  code: string
  label: string | null
  active: boolean
  scanCount: number
}

export const FRONTEND_URL = import.meta.env.VITE_FRONTEND_URL ?? 'http://localhost:5173'
export const scanUrl = (code: string) => `${FRONTEND_URL}/scan/${code}`
