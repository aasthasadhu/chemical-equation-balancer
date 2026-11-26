/*
# Chemical Equation Balancer — core schema (single-tenant, no auth)

1. New Tables
- `reactions` — one row per successfully balanced equation.
  - `id` uuid PK
  - `input_equation` text (original input)
  - `balanced_equation` text (primary balanced output string)
  - `reactants` text[] (parsed reactant formulas)
  - `products` text[] (parsed product formulas)
  - `elements` text[] (unique element symbols in the reaction)
  - `matrix` jsonb (element-by-compound coefficient matrix)
  - `rref` jsonb (reduced row echelon form)
  - `pivot_cols` int[] (pivot column indices)
  - `rank` int (matrix rank)
  - `nullity` int (dimension of null space)
  - `null_space_basis` jsonb (basis vectors as arrays of fractions [num,den])
  - `solutions` jsonb (array of {coefficients, balancedEquation})
  - `has_multiple_solutions` boolean
  - `created_at` timestamptz
- `compounds` — one row per compound referenced by a reaction.
  - `id` uuid PK
  - `reaction_id` uuid FK -> reactions.id ON DELETE CASCADE
  - `formula` text
  - `side` text ('reactant' | 'product')
  - `counts` jsonb (element -> atom count map)
- `balanced_results` — detailed per-solution verification records.
  - `id` uuid PK
  - `reaction_id` uuid FK -> reactions.id ON DELETE CASCADE
  - `coefficients` int[]
  - `balanced_equation` text
  - `verified` boolean (atom conservation check passed)
  - `created_at` timestamptz

2. Security
- Enable RLS on all three tables.
- Grant CRUD to anon + authenticated (intentionally public, single-tenant, no sign-in).
- Add 4 separate policies per table (select/insert/update/delete) using `USING (true)` because the data is intentionally shared.

3. Indexes
- reactions.created_at DESC (recent history listing)
- compounds.reaction_id (join lookups)
- balanced_results.reaction_id (join lookups)
*/

CREATE TABLE IF NOT EXISTS reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  input_equation text NOT NULL,
  balanced_equation text NOT NULL,
  reactants text[] NOT NULL DEFAULT '{}',
  products text[] NOT NULL DEFAULT '{}',
  elements text[] NOT NULL DEFAULT '{}',
  matrix jsonb NOT NULL DEFAULT '[]'::jsonb,
  rref jsonb NOT NULL DEFAULT '[]'::jsonb,
  pivot_cols int[] NOT NULL DEFAULT '{}',
  rank int NOT NULL DEFAULT 0,
  nullity int NOT NULL DEFAULT 0,
  null_space_basis jsonb NOT NULL DEFAULT '[]'::jsonb,
  solutions jsonb NOT NULL DEFAULT '[]'::jsonb,
  has_multiple_solutions boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS compounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reaction_id uuid NOT NULL REFERENCES reactions(id) ON DELETE CASCADE,
  formula text NOT NULL,
  side text NOT NULL CHECK (side IN ('reactant','product')),
  counts jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS balanced_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reaction_id uuid NOT NULL REFERENCES reactions(id) ON DELETE CASCADE,
  coefficients int[] NOT NULL,
  balanced_equation text NOT NULL,
  verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reactions_created_at_idx ON reactions (created_at DESC);
CREATE INDEX IF NOT EXISTS compounds_reaction_id_idx ON compounds (reaction_id);
CREATE INDEX IF NOT EXISTS balanced_results_reaction_id_idx ON balanced_results (reaction_id);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE compounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE balanced_results ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON reactions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON compounds TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON balanced_results TO anon, authenticated;

-- reactions policies
DROP POLICY IF EXISTS "reactions_select_all" ON reactions;
CREATE POLICY "reactions_select_all" ON reactions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "reactions_insert_all" ON reactions;
CREATE POLICY "reactions_insert_all" ON reactions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "reactions_update_all" ON reactions;
CREATE POLICY "reactions_update_all" ON reactions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "reactions_delete_all" ON reactions;
CREATE POLICY "reactions_delete_all" ON reactions FOR DELETE TO anon, authenticated USING (true);

-- compounds policies
DROP POLICY IF EXISTS "compounds_select_all" ON compounds;
CREATE POLICY "compounds_select_all" ON compounds FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "compounds_insert_all" ON compounds;
CREATE POLICY "compounds_insert_all" ON compounds FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "compounds_update_all" ON compounds;
CREATE POLICY "compounds_update_all" ON compounds FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "compounds_delete_all" ON compounds;
CREATE POLICY "compounds_delete_all" ON compounds FOR DELETE TO anon, authenticated USING (true);

-- balanced_results policies
DROP POLICY IF EXISTS "results_select_all" ON balanced_results;
CREATE POLICY "results_select_all" ON balanced_results FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "results_insert_all" ON balanced_results;
CREATE POLICY "results_insert_all" ON balanced_results FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "results_update_all" ON balanced_results;
CREATE POLICY "results_update_all" ON balanced_results FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "results_delete_all" ON balanced_results;
CREATE POLICY "results_delete_all" ON balanced_results FOR DELETE TO anon, authenticated USING (true);
