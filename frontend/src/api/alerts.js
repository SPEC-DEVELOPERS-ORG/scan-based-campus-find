import { request } from './client.js'

// body: { category?, location?, keywords? } with at least one. Maximum 5 alerts per student.
export const createAlert = (body) => request('POST', '/alerts', { body })

export const listAlerts = () => request('GET', '/alerts')

export const deleteAlert = (id) => request('DELETE', `/alerts/${id}`)
