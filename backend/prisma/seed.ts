import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/lib/prisma.js'

const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase()
const password = process.env.SEED_ADMIN_PASSWORD

if (!email || !password) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env before seeding.')
  process.exit(1)
}

const admin = await prisma.user.upsert({
  where: { email },
  update: {},
  create: { email, name: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 10) },
})
console.log(`Admin ready: ${admin.email}`)

await prisma.$disconnect()
