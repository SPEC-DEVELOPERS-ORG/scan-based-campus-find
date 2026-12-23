import { request } from './client.js'

export const register = ({ universityEmail, password, displayName }) =>
  request('POST', '/auth/register', { body: { universityEmail, password, displayName } })

export const verifyEmail = (token) => request('POST', '/auth/verify-email', { body: { token } })
export const resendVerification = (universityEmail) => request('POST', '/auth/resend-verification', { body: { universityEmail } })
export const setPassword = (token, password) => request('POST', '/auth/set-password', { body: { token, password } })

export const login = ({ universityEmail, password, mfaCode, recoveryCode }) => request('POST', '/auth/login', { body: { universityEmail, password, mfaCode, recoveryCode } })
export const startMfa = () => request('POST', '/auth/mfa/setup')
export const enableMfa = (code) => request('POST', '/auth/mfa/enable', { body: { code } })
export const disableMfa = (password, factor) => request('POST', '/auth/mfa/disable', { body: { password, ...factor } })
export const regenerateRecoveryCodes = (password, factor) => request('POST', '/auth/mfa/recovery-codes', { body: { password, ...factor } })

export const logout = () => request('POST', '/auth/logout')

export const me = () => request('GET', '/users/me')
