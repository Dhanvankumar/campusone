# Architecture

**One system, many colleges.** One shared PostgreSQL database; every college-owned row carries `college_id`.

## Roles
| Role | Sees | Can do |
|---|---|---|
| super_admin (foundation) | all colleges | everything, adds colleges |
| admin (college) | own college | add students, collect fees, add Mitras, bill Mitras |
| accountant | own college | collect fees, bill Mitras, search |
| mitra | own admissions only | view admissions and own bills |
| student | own profile + receipts | view / print |

## Rules enforced on the server (`backend/src/access.ts`)
- The user is loaded from the database on every request; scope comes from the account, never from the request.
- Anything outside a user's scope returns 404, so ids cannot be probed.
- Global search is staff-only (super admin: all colleges, college staff: own college).
- Roll no. `DEG26005`, receipt no. `DEG/26/0007`, bill no. `MB/26/0001` run in separate series per college and year.
- Fee can never be overpaid (row is locked while a payment is recorded).
- Mitra commission is on what the student has actually paid; a student is billed once; bills are per college.

## Not built yet (next steps)
- Frontend still runs on demo data (`frontend/src/lib/store.ts`); swap its actions for calls to `/api`.
- Online payment gateway (e.g. Razorpay), SMS/WhatsApp receipts, password reset, audit log, file backups.
- Student data is personal data of minors: review DPDP Act 2023 duties before going live (this is not legal advice).
