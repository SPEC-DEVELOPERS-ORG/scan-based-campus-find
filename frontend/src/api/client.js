// Small fetch wrapper for the CampusFind API.
// - Always sends the login cookie (credentials: "include"). No token is stored in JavaScript.
// - request() returns json.data. requestPage() returns { data, meta } for lists.
// - Failures throw ApiError { status, code, message, details }.

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor({ status = 0, code = 'NETWORK_ERROR', message = 'Something went wrong', details = [] }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function buildUrl(path, query) {
  const url = `${API_URL}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, value)
  })
  const text = params.toString()
  return text ? `${url}?${text}` : url
}

async function send(method, path, { body, query, formData } = {}) {
  const options = { method, credentials: 'include', headers: {} }
  if (formData) {
    options.body = formData // the browser sets the multipart header itself
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(buildUrl(path, query), options)
  } catch {
    throw new ApiError({ message: 'Cannot reach the server. Check your connection and try again.' })
  }

  if (response.status === 204) return {}

  let json
  try {
    json = await response.json()
  } catch {
    throw new ApiError({ status: response.status, message: 'The server sent an unexpected answer.' })
  }

  if (!response.ok) {
    const error = json && json.error ? json.error : {}
    throw new ApiError({
      status: response.status,
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || 'Something went wrong',
      details: error.details || [],
    })
  }
  return json
}

export async function request(method, path, options) {
  const json = await send(method, path, options)
  return json.data ?? null
}

export async function requestPage(method, path, options) {
  const json = await send(method, path, options)
  return { data: json.data ?? [], meta: json.meta ?? { page: 1, limit: 20, total: 0 } }
}

// "/api/v1/images/x.png" -> "http://localhost:5000/api/v1/images/x.png"
export function imageUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  const origin = API_URL.replace(/\/api\/v1$/, '')
  return `${origin}${path}`
}

// Friendly text for any error, plus { field: message } for 422 validation errors.
export function formatApiError(error) {
  if (!(error instanceof ApiError)) {
    return { message: 'Something went wrong. Please try again.', fields: {} }
  }
  const fields = {}
  if (error.status === 422) {
    error.details.forEach((detail) => {
      if (detail.field && !fields[detail.field]) fields[detail.field] = detail.message
    })
  }
  const messages = {
    401: error.message || 'Please sign in to continue.',
    403: error.message || 'You are not allowed to do that.',
    404: 'We could not find what you were looking for.',
    409: error.message,
    429: 'Too many attempts. Please wait a few minutes and try again.',
    500: 'The server had a problem. Please try again later.',
  }
  const message = error.status === 422 && Object.keys(fields).length ? 'Please fix the highlighted fields.' : messages[error.status] || error.message
  return { message, fields }
}
