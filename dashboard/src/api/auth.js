import { request } from './client.js'

export const login = ({ universityEmail, password, mfaCode, recoveryCode }) => request('POST', '/auth/login', { body: { universityEmail, password, mfaCode, recoveryCode } })

export const logout = () => request('POST', '/auth/logout')

export const me = () => request('GET', '/users/me')
