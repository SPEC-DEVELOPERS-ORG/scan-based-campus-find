import { request } from './client.js'

// Active campus locations: [{ id, name, buildingCode, isActive }]
export const listLocations = () => request('GET', '/locations')
