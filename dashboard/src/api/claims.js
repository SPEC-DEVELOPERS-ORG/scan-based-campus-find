import { request, requestPage } from './client.js'

export const listClaims = (query) => requestPage('GET', '/admin/claims', { query })
export const getClaim = (id) => request('GET', `/admin/claims/${id}`)
export const reviewClaim = (id, decision, note) => request('PATCH', `/admin/claims/${id}`, { body: { decision, note } })
export const markReturned = (id) => request('POST', `/admin/claims/${id}/mark-returned`)
