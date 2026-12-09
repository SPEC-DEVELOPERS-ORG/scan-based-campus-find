import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/error-handler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { healthRouter } from './modules/health/health.routes.js'
import { locationsRouter } from './modules/locations/locations.routes.js'
import { scanRouter } from './modules/scan/scan.routes.js'
import { usersRouter } from './modules/users/users.routes.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.CORS_ORIGINS }))
app.use(express.json({ limit: '1mb' }))
if (env.NODE_ENV !== 'test') app.use(morgan('dev'))

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
app.use('/api/locations', locationsRouter)
app.use('/api/scan', scanRouter)

app.use(notFound)
app.use(errorHandler)
