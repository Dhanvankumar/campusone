-- CampusOne schema. Safe to run more than once.
-- Multi-college design: one shared database, every college-owned row carries college_id.
-- Access control lives in the API (src/access.ts); add Postgres row-level security as a second layer if you like.

CREATE TABLE IF NOT EXISTS colleges (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  short       text NOT NULL UNIQUE CHECK (short ~ '^[A-Z0-9]{2,6}$'),
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  college_id  integer NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  name        text NOT NULL,
  fee         integer NOT NULL CHECK (fee >= 0),            -- whole rupees
  UNIQUE (college_id, name)
);

CREATE TABLE IF NOT EXISTS mitras (
  id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name              text NOT NULL,
  phone             text NOT NULL,
  commission_type   text NOT NULL CHECK (commission_type IN ('percent','fixed')),
  commission_value  integer NOT NULL CHECK (commission_value >= 0),
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- A Mitra can work with more than one college.
CREATE TABLE IF NOT EXISTS mitra_colleges (
  mitra_id    integer NOT NULL REFERENCES mitras(id) ON DELETE CASCADE,
  college_id  integer NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  PRIMARY KEY (mitra_id, college_id)
);

CREATE TABLE IF NOT EXISTS bills (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bill_no     text NOT NULL UNIQUE,
  mitra_id    integer NOT NULL REFERENCES mitras(id),
  college_id  integer NOT NULL REFERENCES colleges(id),     -- each college pays its own Mitra bills
  total       integer NOT NULL CHECK (total >= 0),
  status      text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','paid')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  paid_at     timestamptz
);

CREATE TABLE IF NOT EXISTS students (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  college_id      integer NOT NULL REFERENCES colleges(id),
  course_id       integer NOT NULL REFERENCES courses(id),
  name            text NOT NULL,
  father_name     text NOT NULL,
  roll_no         text NOT NULL,
  phone           text NOT NULL,
  admission_date  date NOT NULL DEFAULT CURRENT_DATE,
  mitra_id        integer REFERENCES mitras(id),
  bill_id         integer REFERENCES bills(id),             -- set once the Mitra commission is billed
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (college_id, roll_no)
);
CREATE INDEX IF NOT EXISTS students_college_idx ON students (college_id);
CREATE INDEX IF NOT EXISTS students_mitra_idx   ON students (mitra_id);

CREATE TABLE IF NOT EXISTS bill_lines (
  bill_id     integer NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  student_id  integer NOT NULL UNIQUE REFERENCES students(id),  -- a student is billed at most once
  paid        integer NOT NULL CHECK (paid >= 0),
  amount      integer NOT NULL CHECK (amount >= 0),
  PRIMARY KEY (bill_id, student_id)
);

CREATE TABLE IF NOT EXISTS payments (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id  integer NOT NULL REFERENCES students(id),
  college_id  integer NOT NULL REFERENCES colleges(id),
  receipt_no  text NOT NULL,
  amount      integer NOT NULL CHECK (amount > 0),
  method      text NOT NULL CHECK (method IN ('Cash','UPI','Card','Bank')),
  note        text,
  paid_on     timestamptz NOT NULL DEFAULT now(),
  created_by  integer,
  UNIQUE (college_id, receipt_no)
);
CREATE INDEX IF NOT EXISTS payments_student_idx ON payments (student_id);

CREATE TABLE IF NOT EXISTS users (
  id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           text NOT NULL,
  email          text NOT NULL UNIQUE,
  password_hash  text NOT NULL,
  role           text NOT NULL CHECK (role IN ('super_admin','admin','accountant','student','mitra')),
  college_id     integer REFERENCES colleges(id),
  student_id     integer REFERENCES students(id),
  mitra_id       integer REFERENCES mitras(id),
  active         boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (role = 'super_admin') OR
    (role IN ('admin','accountant') AND college_id IS NOT NULL) OR
    (role = 'student' AND student_id IS NOT NULL) OR
    (role = 'mitra' AND mitra_id IS NOT NULL)
  )
);

-- Separate roll-number / receipt / bill series per college and per year (race-safe via upsert).
CREATE TABLE IF NOT EXISTS counters (
  scope  text NOT NULL,        -- 'roll:<collegeId>' | 'receipt:<collegeId>' | 'bill'
  yy     integer NOT NULL,
  value  integer NOT NULL,
  PRIMARY KEY (scope, yy)
);
