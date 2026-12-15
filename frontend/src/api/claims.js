import { request, requestPage } from './client.js'

// answers: [{ questionId, answerText }]
export const createClaim = (itemId, answers) => request('POST', `/items/${itemId}/claims`, { body: { answers } })

export const getClaim = (id) => request('GET', `/claims/${id}`)

export const listMyClaims = (query) => requestPage('GET', '/users/me/claims', { query })

export const withdrawClaim = (id) => request('POST', `/claims/${id}/withdraw`)
