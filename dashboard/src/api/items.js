import { requestPage } from './client.js'

export const listUnlistedItems = (query) => requestPage('GET', '/admin/items/unlisted', { query })
