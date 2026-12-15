import { request, requestPage } from './client.js'

// query: q, category, reportType, location, dateFrom, dateTo, page, limit. Returns { data, meta }.
export const listItems = (query) => requestPage('GET', '/items', { query })

export const getItem = (id) => request('GET', `/items/${id}`)

export const createItem = (body) => request('POST', '/items', { body })

// Editable: title, description, location, eventDate
export const updateItem = (id, body) => request('PATCH', `/items/${id}`, { body })

// Lost reports only.
export const closeItem = (id) => request('POST', `/items/${id}/close`)

// files: array of File objects (JPEG/PNG/WebP, max 5 MB each, max 3 per report).
export const uploadImages = (id, files) => {
  const formData = new FormData()
  files.forEach((file) => formData.append('images', file))
  return request('POST', `/items/${id}/images`, { formData })
}

// [{ id, text }]
export const getVerificationQuestions = (id) => request('GET', `/items/${id}/verification-questions`)

export const listMyItems = (query) => requestPage('GET', '/users/me/items', { query })
