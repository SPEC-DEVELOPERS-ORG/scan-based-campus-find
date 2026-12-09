import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { signToken } from '../src/lib/jwt.js'
import { prisma } from '../src/lib/prisma.js'

const suffix = Date.now()
let adminToken: string
let studentToken: string
const createdUserIds: string[] = []
const createdLocationIds: string[] = []

beforeAll(async () => {
  const admin = await prisma.user.create({
    data: { email: `admin-${suffix}@test.local`, name: 'Test Admin', role: 'ADMIN', passwordHash: 'x' },
  })
  createdUserIds.push(admin.id)
  adminToken = signToken({ sub: admin.id, role: admin.role })
})

afterAll(async () => {
  await prisma.location.deleteMany({ where: { id: { in: createdLocationIds } } })
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } })
  await prisma.$disconnect()
})

describe('health', () => {
  it('reports the API and database as up', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'up' })
  })
})

describe('auth', () => {
  const email = `student-${suffix}@test.local`

  it('registers a student and never returns the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Student', email, password: 'password123' })
    expect(res.status).toBe(201)
    expect(res.body.user.role).toBe('STUDENT')
    expect(res.body.user.passwordHash).toBeUndefined()
    createdUserIds.push(res.body.user.id)
    studentToken = res.body.token
  })

  it('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Again', email, password: 'password123' })
    expect(res.status).toBe(409)
  })

  it('rejects a wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrong-password' })
    expect(res.status).toBe(401)
  })

  it('logs in and returns the current user from /me', async () => {
    const login = await request(app).post('/api/auth/login').send({ email, password: 'password123' })
    expect(login.status).toBe(200)
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`)
    expect(me.status).toBe(200)
    expect(me.body.user.email).toBe(email)
  })

  it('validates the request body', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email' })
    expect(res.status).toBe(400)
  })
})

describe('RBAC', () => {
  it('blocks anonymous users from creating locations', async () => {
    const res = await request(app).post('/api/locations').send({ name: 'Nope' })
    expect(res.status).toBe(401)
  })

  it('blocks students from admin routes', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${studentToken}`)
    expect(res.status).toBe(403)
  })
})

describe('locations and scanning', () => {
  it('lets an admin create a location and a QR code that resolves when scanned', async () => {
    const created = await request(app)
      .post('/api/locations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Library ${suffix}`, category: 'LIBRARY', building: 'Main' })
    expect(created.status).toBe(201)
    const locationId = created.body.location.id
    createdLocationIds.push(locationId)

    const qr = await request(app)
      .post(`/api/locations/${locationId}/qr-codes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ label: 'Front door' })
    expect(qr.status).toBe(201)

    const scan = await request(app).get(`/api/scan/${qr.body.qrCode.code}`)
    expect(scan.status).toBe(200)
    expect(scan.body.location.id).toBe(locationId)

    const stored = await prisma.qrCode.findUnique({ where: { code: qr.body.qrCode.code } })
    expect(stored?.scanCount).toBe(1)
  })

  it('returns 404 for an unknown QR code', async () => {
    const res = await request(app).get('/api/scan/does-not-exist')
    expect(res.status).toBe(404)
  })
})
