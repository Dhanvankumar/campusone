# CampusOne — College & Fee Management (frontend)

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Zustand

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
SINGLE=1 npm run build   # one self-contained dist/index.html
```

## What's inside
- **Students + fees** — profile shows *Payment Done* when fully paid; printable receipt (Print → Save as PDF).
- **College Mitra** — admissions per Mitra, configurable commission (percent / fixed), commission bills raised only after the student has paid.
- **Global search** — `Ctrl/⌘ + K`; name, roll number, father's name, course, college, phone. Super admin searches all colleges, college admin only their own.
- **Multi-college** — every record carries `collegeId`; separate roll-number and receipt series per college.
- **Roles** — super admin, college admin, accountant, college Mitra, student (each sees only their own scope).

## Demo mode
There is no backend yet. `src/lib/store.ts` is the single data layer (Zustand + localStorage) and
`src/lib/seed.ts` holds demo data. To go live, replace the store actions with API calls
(e.g. TanStack Query) and add real authentication — pages do not need to change.
Row-level checks in `useScope()` are for UX only; **enforce the same rules on the server**.

## Structure
```
src/
  lib/        types · seed · store (data layer) · hooks (role scoping) · utils (fee & commission maths)
  components/ ui primitives · Layout · SearchPalette
  pages/      Login · Dashboard · Students · StudentProfile · Receipt · Mitras · MitraDetail · Bill
```
