// Claims API (F11 + F12) on top of the shared client from F3.
import { request, requestPage, ApiError } from './client.js'

export { ApiError }

// original exports, kept
export const createClaim = (itemId, answers) =>
  request('POST', `/items/${itemId}/claims`, { body: { answers } })
export const getClaim = (id) => request('GET', `/claims/${id}`)
export const listMyClaims = (query) => requestPage('GET', '/users/me/claims', { query })
export const withdrawClaim = (id) => request('POST', `/claims/${id}/withdraw`)

// F11: names used by ClaimPage
export const getItem = (id) => request('GET', `/items/${id}`)
export const getVerificationQuestions = (itemId) =>
  request('GET', `/items/${itemId}/verification-questions`)
export const submitClaim = createClaim

// F12: take a page number and return { data, meta }, like the pages expect
export const getMyItems = (page = 1) => listMyItemsPage(page)
export const getMyClaims = (page = 1) => listMyClaims({ page, limit: 10 })
const listMyItemsPage = (page) => requestPage('GET', '/users/me/items', { query: { page, limit: 10 } })

// { data, meta } -> { rows, page, totalPages }
export function normalizeList(body) {
  const data = body?.data
  const rows = Array.isArray(data) ? data : data?.items || data?.claims || data?.results || []
  const meta = body?.meta || body?.pagination || data?.pagination || data?.meta || {}
  const page = Number(meta.page) || 1
  const totalPages =
    Number(meta.totalPages ?? meta.pages) ||
    (meta.total && meta.limit ? Math.ceil(meta.total / meta.limit) : 1)
  return { rows, page, totalPages }
}
