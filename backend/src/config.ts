import 'dotenv/config'

function need(name: string): string {
  const v = process.env[name]
  if (!v) {
    console.error(`Missing required environment variable ${name}. See .env.example`)
    process.exit(1)
  }
  return v
}

const jwtSecret = need('JWT_SECRET')
if (jwtSecret.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters.')
  process.exit(1)
}

export const config = {
  databaseUrl: need('DATABASE_URL'),
  jwtSecret,
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  seedPassword: process.env.SEED_PASSWORD || '',
}
