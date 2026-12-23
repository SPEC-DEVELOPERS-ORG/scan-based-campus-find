import { request, requestPage } from './client.js'

export const listUsers = (query) => requestPage('GET', '/admin/users', { query })
export const createUser = (body) => request('POST', '/admin/users', { body })
export const updateStatus = (id, accountStatus) => request('PATCH', `/admin/users/${id}/status`, { body: { accountStatus } })
export const deleteUser = (id, reason) => request('DELETE', `/admin/users/${id}`, { body: { reason } })
