# CampusOne backend

Node 20+ · Express 5 · PostgreSQL · TypeScript · zod · JWT

## Run locally
```bash
docker compose up -d                # from the project root (or use your own PostgreSQL)
cd backend
cp .env.example .env                # set DATABASE_URL and JWT_SECRET (openssl rand -base64 48)
npm install
npm run db:migrate                  # creates tables
npm run db:seed                     # demo data + demo users (prints their password; fresh database only)
npm run dev                         # http://localhost:4000
TEST_PASSWORD=<printed password> npm test   # end-to-end checks (API must be running)
```

## API (all `/api/*` except login need `Authorization: Bearer <token>`)
| Method | Path | Who |
|---|---|---|
| POST | /api/auth/login `{email,password}` | anyone |
| GET | /api/auth/me | signed in |
| GET | /api/colleges | all (own scope) |
| POST | /api/colleges `{name,short,courses[]}` | super_admin |
| POST | /api/colleges/courses | super_admin, admin |
| GET | /api/students?q=&status=&limit=&offset= | all (own scope) |
| POST | /api/students | super_admin, admin |
| GET | /api/students/:id | all (own scope) |
| POST | /api/students/:id/payments `{amount,method,note}` | staff |
| GET | /api/payments/:id/receipt | all (own scope) |
| GET | /api/search?q= | staff |
| GET | /api/mitras, POST /api/mitras | staff / super_admin, admin |
| GET | /api/mitras/:id | staff, the Mitra themself |
| POST | /api/mitras/:id/bills `{collegeId}` | staff |
| GET | /api/bills/:id, POST /api/bills/:id/pay | staff (pay) / staff + own Mitra (read) |
| GET | /api/dashboard | staff |

Money is whole rupees (integers). Demo users from the seed all share one password; delete them before production.
