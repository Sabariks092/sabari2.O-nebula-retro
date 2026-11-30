/**
 * Database schema (Neon / Postgres). Every statement is idempotent, so it can run on every
 * setup: `npm run db:setup`, or the "Initialise database" button on the admin dashboard.
 */
export const SCHEMA: string[] = [
  `CREATE EXTENSION IF NOT EXISTS pgcrypto`,

  // one row: identity, contact info, resume, hero/about copy and section headings
  `CREATE TABLE IF NOT EXISTS profile (
     id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
     data jsonb NOT NULL DEFAULT '{}'::jsonb,
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS works (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     slug text NOT NULL UNIQUE,
     title text NOT NULL,
     category text NOT NULL DEFAULT '',
     kind text NOT NULL DEFAULT 'personal',
     company text,
     company_url text,
     role text,
     status text,
     summary text NOT NULL DEFAULT '',
     description text NOT NULL DEFAULT '',
     highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
     skills jsonb NOT NULL DEFAULT '[]'::jsonb,
     start_date date,
     end_date date,
     ongoing boolean NOT NULL DEFAULT false,
     github_url text,
     live_url text,
     links jsonb NOT NULL DEFAULT '[]'::jsonb,
     cover jsonb,
     screenshots jsonb NOT NULL DEFAULT '[]'::jsonb,
     accent text NOT NULL DEFAULT '#7c5cff',
     placement text NOT NULL DEFAULT 'featured',
     published boolean NOT NULL DEFAULT true,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS experiences (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     role text NOT NULL,
     company text NOT NULL,
     company_url text,
     location text,
     employment_type text,
     work_mode text,
     start_date date,
     end_date date,
     current boolean NOT NULL DEFAULT false,
     summary text NOT NULL DEFAULT '',
     points jsonb NOT NULL DEFAULT '[]'::jsonb,
     skills jsonb NOT NULL DEFAULT '[]'::jsonb,
     logo jsonb,
     published boolean NOT NULL DEFAULT true,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS skill_categories (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     name text NOT NULL UNIQUE,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS skills (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     category_id uuid NOT NULL REFERENCES skill_categories(id) ON DELETE CASCADE,
     name text NOT NULL,
     level smallint,
     years numeric(4,1),
     icon jsonb,
     in_marquee boolean NOT NULL DEFAULT false,
     in_ring boolean NOT NULL DEFAULT false,
     published boolean NOT NULL DEFAULT true,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS education (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     title text NOT NULL,
     institution text NOT NULL,
     location text,
     start_date date,
     end_date date,
     current boolean NOT NULL DEFAULT false,
     score text,
     description text NOT NULL DEFAULT '',
     featured boolean NOT NULL DEFAULT false,
     published boolean NOT NULL DEFAULT true,
     sort_order integer NOT NULL DEFAULT 0,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS enquiries (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     name text NOT NULL,
     email text NOT NULL,
     phone text,
     topic text,
     message text NOT NULL,
     status text NOT NULL DEFAULT 'new',
     notes text NOT NULL DEFAULT '',
     ip text,
     user_agent text,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,

  `CREATE INDEX IF NOT EXISTS works_order_idx ON works (placement, sort_order)`,
  `CREATE INDEX IF NOT EXISTS experiences_order_idx ON experiences (sort_order)`,
  `CREATE INDEX IF NOT EXISTS skills_cat_idx ON skills (category_id, sort_order)`,
  `CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries (status, created_at DESC)`,
];
