/**
 * Database schema (Neon / Postgres). Every statement is idempotent, so it can run on every
 * setup: `npm run db:setup`, or the "Initialise database" button on the admin dashboard.
 */
const TABLES: string[] = [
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
     company_logo jsonb,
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
     logo jsonb,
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

/**
 * Changes for databases created before a column or data fix existed. Safe to run any number of
 * times: columns use IF NOT EXISTS and data fixes record themselves in schema_migrations, so a
 * later edit in the admin is never overwritten. Runs automatically once per server instance
 * (see migrate() in lib/repo.ts), and with every "Initialise database" / db:setup.
 */
export const MIGRATIONS: string[] = [
  `ALTER TABLE education ADD COLUMN IF NOT EXISTS logo jsonb`,
  `ALTER TABLE works ADD COLUMN IF NOT EXISTS company_logo jsonb`,

  `CREATE TABLE IF NOT EXISTS schema_migrations (
     id text PRIMARY KEY,
     applied_at timestamptz NOT NULL DEFAULT now()
   )`,

  // "State management" category removed: Redux Toolkit and Zustand join Frontend; npm is added to
  // "Desktop and tooling" if missing; all three get the bundled icons in /public/skills
  // (only where no icon was uploaded)
  `DO $$
   DECLARE sm uuid; fe uuid; tooling uuid; base int;
   BEGIN
     IF EXISTS (SELECT 1 FROM schema_migrations WHERE id = '2026-12-skills-state-management') THEN RETURN; END IF;

     SELECT id INTO sm FROM skill_categories WHERE lower(trim(name)) = 'state management' LIMIT 1;
     SELECT id INTO fe FROM skill_categories WHERE lower(trim(name)) = 'frontend' LIMIT 1;
     IF sm IS NOT NULL AND fe IS NOT NULL THEN
       SELECT coalesce(max(sort_order), 0) INTO base FROM skills WHERE category_id = fe;
       UPDATE skills SET category_id = fe, sort_order = base + sort_order WHERE category_id = sm;
     END IF;
     IF sm IS NOT NULL AND NOT EXISTS (SELECT 1 FROM skills WHERE category_id = sm) THEN
       DELETE FROM skill_categories WHERE id = sm;
     END IF;

     IF NOT EXISTS (SELECT 1 FROM skills WHERE lower(trim(name)) = 'npm') THEN
       SELECT id INTO tooling FROM skill_categories WHERE lower(trim(name)) = 'desktop and tooling' LIMIT 1;
       IF tooling IS NOT NULL THEN
         INSERT INTO skills (category_id, name, published, sort_order)
         SELECT tooling, 'npm', true, coalesce(max(sort_order), 0) + 1 FROM skills WHERE category_id = tooling;
       END IF;
     END IF;

     UPDATE skills SET icon = '{"url":"/skills/redux.svg","publicId":"","resourceType":"image","format":"svg"}'::jsonb
       WHERE icon IS NULL AND lower(trim(name)) IN ('redux', 'redux toolkit', 'rtk');
     UPDATE skills SET icon = '{"url":"/skills/zustand.svg","publicId":"","resourceType":"image","format":"svg"}'::jsonb
       WHERE icon IS NULL AND lower(trim(name)) = 'zustand';
     UPDATE skills SET icon = '{"url":"/skills/npm.svg","publicId":"","resourceType":"image","format":"svg"}'::jsonb
       WHERE icon IS NULL AND lower(trim(name)) = 'npm';

     INSERT INTO schema_migrations (id) VALUES ('2026-12-skills-state-management') ON CONFLICT DO NOTHING;
   END $$`,

  // enquiry form options: Job Opportunity, Freelance Work, Collaborations, Others
  `DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM schema_migrations WHERE id = '2026-12-enquiry-topics') THEN RETURN; END IF;
     UPDATE profile
       SET data = jsonb_set(data, '{contact,topics}', '["Job Opportunity","Freelance Work","Collaborations","Others"]'::jsonb, true),
           updated_at = now()
       WHERE id = 1 AND jsonb_typeof(data->'contact') = 'object';
     INSERT INTO schema_migrations (id) VALUES ('2026-12-enquiry-topics') ON CONFLICT DO NOTHING;
   END $$`,
];

export const SCHEMA: string[] = [...TABLES, ...MIGRATIONS];
