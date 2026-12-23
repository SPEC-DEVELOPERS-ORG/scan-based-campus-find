import { request } from './client.js'

export const register = ({ universityEmail, password, displayName }) =>
  request('POST', '/auth/register', { body: { universityEmail, password, displayName } })

export const verifyEmail = (token) => request('POST', '/auth/verify-email', { body: { token } })
export const resendVerification = (universityEmail) => request('POST', '/auth/resend-verification', { body: { universityEmail } })
export const setPassword = (token, password) => request('POST', '/auth/set-password', { body: { token, password } })

export const login = ({ universityEmail, password }) => request('POST', '/auth/login', { body: { universityEmail, password } })

export const logout = () => request('POST', '/auth/logout')

export const me = () => request('GET', '/users/me')
