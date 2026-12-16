import { request } from './client.js'

export const register = ({ universityEmail, password, displayName }) =>
  request('POST', '/auth/register', { body: { universityEmail, password, displayName } })

export const login = ({ universityEmail, password }) => request('POST', '/auth/login', { body: { universityEmail, password } })

export const logout = () => request('POST', '/auth/logout')

export const me = () => request('GET', '/users/me')
