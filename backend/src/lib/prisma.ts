import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'
import { env } from '../config/env.js'

// The pg driver ignores Prisma's `?schema=` URL parameter, so pass it to the adapter explicitly.
const schema = new URL(env.DATABASE_URL).searchParams.get('schema') ?? undefined

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL }, { schema })

export const prisma = new PrismaClient({ adapter })
