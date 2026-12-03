-- ==============================================================================
-- ZAIL REGATTA MANAGEMENT - 100% IDEMPOTENT SUPABASE POSTGRESQL SCHEMA
-- ==============================================================================
-- Dieses Skript kann JEDERZEIT sicher und beliebig oft im Supabase SQL Editor
-- ausgeführt werden! Es überschreibt/löscht KEINE vorhandenen Tabellen oder Daten.
-- Bereits existierende Tabellen bleiben unberührt, fehlende Spalten oder Tabellen
-- werden automatisch und ohne Datenverlust ergänzt.
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 2. TABLES (CREATE IF NOT EXISTS)
-- ------------------------------------------------------------------------------

-- 2.1 TABLE: REGATTAS
CREATE TABLE IF NOT EXISTS regattas (
    id TEXT PRIMARY KEY DEFAULT ('reg-' || substr(gen_random_uuid()::text, 1, 8)),
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'fleet' CHECK (type IN ('fleet', 'yardstick', 'league', 'classic')),
    boat_class TEXT NOT NULL,
    location TEXT NOT NULL,
    address TEXT,
    organizer_id TEXT DEFAULT 'guest-host',
    organizer_name TEXT DEFAULT 'Regattaleitung',
    organizer_club TEXT,
    access_pin TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    registration_opens_at TIMESTAMPTZ,
    registration_deadline TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed', 'cancelled')),
    uses_tracking BOOLEAN DEFAULT false,
    scoring_system TEXT DEFAULT 'low-point' CHECK (scoring_system IN ('low-point', 'yardstick', 'league')),
    discard_rule JSONB DEFAULT '{"enabled": false, "racesForFirstDiscard": 99999, "racesForSecondDiscard": 99999}'::jsonb,
    entry_fee_eur NUMERIC(10, 2),
    allow_protests BOOLEAN DEFAULT true,
    course_type TEXT,
    course_length_nm NUMERIC(5, 2),
    laps INTEGER,
    gate_type TEXT CHECK (gate_type IS NULL OR gate_type IN ('single', 'gate')),
    current_race_info JSONB DEFAULT '{}'::jsonb,
    description TEXT,
    image_url TEXT,
    payment_info TEXT,
    coordinates JSONB DEFAULT '{"lat": 54.43, "lon": 10.17, "zoom": 13}'::jsonb,
    fleet_size INTEGER DEFAULT 20,
    boats_per_race INTEGER DEFAULT 6,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2.2 TABLE: REGISTRATIONS (Competitors & Teams)
CREATE TABLE IF NOT EXISTS registrations (
    id TEXT PRIMARY KEY DEFAULT ('team-' || substr(gen_random_uuid()::text, 1, 8)),
    regatta_id TEXT NOT NULL REFERENCES regattas(id) ON DELETE CASCADE,
    team_name TEXT NOT NULL,
    skipper_name TEXT NOT NULL,
    club TEXT NOT NULL,
    club_short TEXT NOT NULL,
    sail_number TEXT,
    boat_class TEXT NOT NULL,
    yardstick INTEGER,
    check_in_status TEXT DEFAULT 'registered' CHECK (check_in_status IN ('registered', 'paid', 'checked_in')),
    contact_email TEXT,
    contact_phone TEXT,
    contact_info TEXT,
    crew_members JSONB DEFAULT '[]'::jsonb,
    color_hex TEXT DEFAULT '#0284c7',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2.3 TABLE: LEAGUE_FLIGHTS (Flights & Races)
CREATE TABLE IF NOT EXISTS league_flights (
    id TEXT PRIMARY KEY DEFAULT ('flight-' || substr(gen_random_uuid()::text, 1, 8)),
    regatta_id TEXT NOT NULL REFERENCES regattas(id) ON DELETE CASCADE,
    flight_number INTEGER NOT NULL DEFAULT 1,
    race_number INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'finished', 'abandoned')),
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    mappings JSONB NOT NULL DEFAULT '[]'::jsonb,
    wind_speed_knots NUMERIC(5, 1),
    wind_direction_degrees NUMERIC(5, 1),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2.4 TABLE: RACE_RESULTS (Finishes, Points & Penalties)
CREATE TABLE IF NOT EXISTS race_results (
    id TEXT PRIMARY KEY DEFAULT ('res-' || substr(gen_random_uuid()::text, 1, 8)),
    race_id TEXT NOT NULL REFERENCES league_flights(id) ON DELETE CASCADE,
    regatta_id TEXT NOT NULL REFERENCES regattas(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    finish_position INTEGER,
    points NUMERIC(6, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'OK',
    notes TEXT,
    elapsed_seconds NUMERIC(10, 2),
    corrected_seconds NUMERIC(10, 2),
    finish_time_str TEXT,
    is_discarded BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2.5 TABLE: PROTEST_ENTRIES (Jury & Hearings)
CREATE TABLE IF NOT EXISTS protest_entries (
    id TEXT PRIMARY KEY DEFAULT ('prot-' || substr(gen_random_uuid()::text, 1, 8)),
    regatta_id TEXT NOT NULL REFERENCES regattas(id) ON DELETE CASCADE,
    race_number INTEGER NOT NULL DEFAULT 1,
    flight_id TEXT,
    flight_number INTEGER,
    initiator_team_id TEXT,
    initiator_team_name TEXT NOT NULL,
    initiator_sail_no TEXT,
    protested_team_id TEXT,
    protested_team_name TEXT,
    protested_sail_no TEXT,
    rule_violated TEXT NOT NULL,
    incident_time TEXT NOT NULL,
    description TEXT NOT NULL,
    witnesses TEXT,
    hearing_time TEXT,
    hearing_location TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'decided', 'dismissed')),
    decision TEXT,
    penalty_awarded TEXT,
    submitted_at TIMESTAMPTZ DEFAULT now()
);

-- 2.6 TABLE: REGATTA_DOCUMENTS (Official Notice Board / Dokumente)
CREATE TABLE IF NOT EXISTS regatta_documents (
    id TEXT PRIMARY KEY DEFAULT ('doc-' || substr(gen_random_uuid()::text, 1, 8)),
    regatta_id TEXT NOT NULL REFERENCES regattas(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Notice',
    file_url TEXT NOT NULL,
    file_type TEXT DEFAULT 'application/pdf',
    file_size_kb NUMERIC(10, 2) DEFAULT 0,
    published_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 3. SCHEMA MIGRATIONS (IDEMPOTENT COLUMN ADDITIONS)
-- ------------------------------------------------------------------------------
-- Stellt sicher, dass neue Spalten auch in bestehenden Tabellen ergänzt werden,
-- ohne vorhandene Daten zu berühren.

-- Columns for regattas
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS total_races_planned INTEGER DEFAULT 5;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS registration_opens_at TIMESTAMPTZ;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS registration_deadline TIMESTAMPTZ;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS allow_protests BOOLEAN DEFAULT true;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS organizer_club TEXT;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS access_pin TEXT;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS current_race_info JSONB DEFAULT '{}'::jsonb;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS discard_rule JSONB DEFAULT '{"enabled": false, "racesForFirstDiscard": 99999, "racesForSecondDiscard": 99999}'::jsonb;
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS entry_fee_eur NUMERIC(10, 2);
ALTER TABLE regattas ADD COLUMN IF NOT EXISTS payment_info TEXT;

-- Columns for registrations
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS yardstick INTEGER;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS check_in_status TEXT DEFAULT 'registered';
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS contact_phone TEXT;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS contact_info TEXT;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS competitor_pin TEXT;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS crew_members JSONB DEFAULT '[]'::jsonb;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS color_hex TEXT DEFAULT '#0284c7';

-- Columns for league_flights
ALTER TABLE league_flights ADD COLUMN IF NOT EXISTS boat_class TEXT;
ALTER TABLE league_flights ADD COLUMN IF NOT EXISTS mappings JSONB DEFAULT '[]'::jsonb;
ALTER TABLE league_flights ADD COLUMN IF NOT EXISTS wind_speed_knots NUMERIC(5, 1);
ALTER TABLE league_flights ADD COLUMN IF NOT EXISTS wind_direction_degrees NUMERIC(5, 1);

-- Columns for race_results
ALTER TABLE race_results ADD COLUMN IF NOT EXISTS elapsed_seconds NUMERIC(10, 2);
ALTER TABLE race_results ADD COLUMN IF NOT EXISTS corrected_seconds NUMERIC(10, 2);
ALTER TABLE race_results ADD COLUMN IF NOT EXISTS finish_time_str TEXT;
ALTER TABLE race_results ADD COLUMN IF NOT EXISTS is_discarded BOOLEAN DEFAULT false;

-- Columns for protest_entries
ALTER TABLE protest_entries ADD COLUMN IF NOT EXISTS witnesses TEXT;
ALTER TABLE protest_entries ADD COLUMN IF NOT EXISTS hearing_time TEXT;
ALTER TABLE protest_entries ADD COLUMN IF NOT EXISTS hearing_location TEXT;
ALTER TABLE protest_entries ADD COLUMN IF NOT EXISTS decision TEXT;
ALTER TABLE protest_entries ADD COLUMN IF NOT EXISTS penalty_awarded TEXT;

-- Columns for regatta_documents
ALTER TABLE regatta_documents ADD COLUMN IF NOT EXISTS file_type TEXT DEFAULT 'application/pdf';
ALTER TABLE regatta_documents ADD COLUMN IF NOT EXISTS file_size_kb NUMERIC(10, 2) DEFAULT 0;

-- ------------------------------------------------------------------------------
-- 4. PERFORMANCE INDEXES (IF NOT EXISTS)
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_regattas_status ON regattas(status);
CREATE INDEX IF NOT EXISTS idx_regattas_start_date ON regattas(start_date);
CREATE INDEX IF NOT EXISTS idx_registrations_regatta ON registrations(regatta_id);
CREATE INDEX IF NOT EXISTS idx_registrations_class ON registrations(regatta_id, boat_class);
CREATE INDEX IF NOT EXISTS idx_flights_regatta ON league_flights(regatta_id, flight_number, race_number);
CREATE INDEX IF NOT EXISTS idx_results_regatta_race ON race_results(regatta_id, race_id);
CREATE INDEX IF NOT EXISTS idx_results_team ON race_results(team_id);
CREATE INDEX IF NOT EXISTS idx_protests_regatta ON protest_entries(regatta_id);
CREATE INDEX IF NOT EXISTS idx_documents_regatta ON regatta_documents(regatta_id);

-- ------------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) & POLICIES
-- ------------------------------------------------------------------------------
-- Enable RLS
ALTER TABLE regattas ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE race_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE protest_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE regatta_documents ENABLE ROW LEVEL SECURITY;

-- Clean existing policies safely (idempotent)
DROP POLICY IF EXISTS "Public read access for regattas" ON regattas;
DROP POLICY IF EXISTS "Public write access for regattas" ON regattas;
DROP POLICY IF EXISTS "Public update access for regattas" ON regattas;
DROP POLICY IF EXISTS "Public delete access for regattas" ON regattas;

DROP POLICY IF EXISTS "Public read access for registrations" ON registrations;
DROP POLICY IF EXISTS "Public insert access for registrations" ON registrations;
DROP POLICY IF EXISTS "Public update access for registrations" ON registrations;
DROP POLICY IF EXISTS "Public delete access for registrations" ON registrations;

DROP POLICY IF EXISTS "Public read access for league_flights" ON league_flights;
DROP POLICY IF EXISTS "Public write access for league_flights" ON league_flights;

DROP POLICY IF EXISTS "Public read access for race_results" ON race_results;
DROP POLICY IF EXISTS "Public write access for race_results" ON race_results;

DROP POLICY IF EXISTS "Public read access for protest_entries" ON protest_entries;
DROP POLICY IF EXISTS "Public insert access for protest_entries" ON protest_entries;
DROP POLICY IF EXISTS "Public update access for protest_entries" ON protest_entries;

DROP POLICY IF EXISTS "Public read access for regatta_documents" ON regatta_documents;
DROP POLICY IF EXISTS "Public write access for regatta_documents" ON regatta_documents;

-- REGATTAS POLICIES:
CREATE POLICY "Public read access for regattas"
    ON regattas FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public write access for regattas"
    ON regattas FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "Public update access for regattas"
    ON regattas FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Public delete access for regattas"
    ON regattas FOR DELETE
    TO anon, authenticated
    USING (true);

-- REGISTRATIONS POLICIES:
CREATE POLICY "Public read access for registrations"
    ON registrations FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public insert access for registrations"
    ON registrations FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "Public update access for registrations"
    ON registrations FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Public delete access for registrations"
    ON registrations FOR DELETE
    TO anon, authenticated
    USING (true);

-- LEAGUE_FLIGHTS POLICIES:
CREATE POLICY "Public read access for league_flights"
    ON league_flights FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public write access for league_flights"
    ON league_flights FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- RACE_RESULTS POLICIES:
CREATE POLICY "Public read access for race_results"
    ON race_results FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public write access for race_results"
    ON race_results FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- PROTEST_ENTRIES POLICIES:
CREATE POLICY "Public read access for protest_entries"
    ON protest_entries FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public insert access for protest_entries"
    ON protest_entries FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "Public update access for protest_entries"
    ON protest_entries FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- REGATTA_DOCUMENTS POLICIES:
CREATE POLICY "Public read access for regatta_documents"
    ON regatta_documents FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Public write access for regatta_documents"
    ON regatta_documents FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- ------------------------------------------------------------------------------
-- 6. ENABLE REALTIME (100% IDEMPOTENT)
-- ------------------------------------------------------------------------------
-- Fügt die Tabellen nur hinzu, wenn sie noch nicht in der Publication registriert sind.
-- Verhindert den Fehler: "relation ... is already member of publication"
DO $$
DECLARE
  target_table TEXT;
  all_tables TEXT[] := ARRAY[
    'regattas',
    'registrations',
    'league_flights',
    'race_results',
    'protest_entries',
    'regatta_documents'
  ];
BEGIN
    -- Drop legacy column defaults if table existed before defaults were removed
    ALTER TABLE regattas ALTER COLUMN course_type DROP DEFAULT;
    ALTER TABLE regattas ALTER COLUMN laps DROP DEFAULT;
    ALTER TABLE regattas ALTER COLUMN gate_type DROP DEFAULT;
    ALTER TABLE regattas ALTER COLUMN access_pin DROP DEFAULT;

    -- Publication anlegen, falls noch nicht existent
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  -- Jede Tabelle sicher hinzufügen
  FOREACH target_table IN ARRAY all_tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' AND tablename = target_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE %I', target_table);
    END IF;
  END LOOP;
END $$;

-- ==============================================================================
-- Schema setup complete. 100% wiederholbar (Idempotent).
-- Optional: Für Demo-Testdaten führe danach supabase/seed.sql aus.
-- ==============================================================================
