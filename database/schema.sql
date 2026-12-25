-- Sugar Record System (PostgreSQL / Neon). Safe to run more than once.
CREATE TABLE IF NOT EXISTS access_codes (
  id serial PRIMARY KEY,
  code char(6) NOT NULL UNIQUE CHECK (code ~ '^[0-9]{6}$'),
  person_name text NOT NULL,
  zone text NOT NULL,
  mill text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Wrong tries are tracked per typed name / IP, since a wrong code matches no row
CREATE TABLE IF NOT EXISTS login_attempts (
  key text PRIMARY KEY,
  failed int NOT NULL DEFAULT 0,
  locked_until timestamptz
);

CREATE TABLE IF NOT EXISTS reports (
  id serial PRIMARY KEY,
  submission_id uuid NOT NULL UNIQUE,          -- stops double-tap duplicates
  code_id int NOT NULL REFERENCES access_codes(id),
  report_date date,
  mill_name text,
  bilty_no text,
  vehicle_no text,
  bags int CHECK (bags >= 0),
  original_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Same mill + bilty counted once (ignores case, spaces, dashes)
CREATE UNIQUE INDEX IF NOT EXISTS uq_mill_bilty ON reports (
  lower(regexp_replace(mill_name, '[\s\-]', '', 'g')),
  lower(regexp_replace(bilty_no,  '[\s\-]', '', 'g'))
) WHERE mill_name <> '' AND bilty_no <> '';

CREATE TABLE IF NOT EXISTS parties (
  id serial PRIMARY KEY,
  report_id int NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('real','fake')),
  name text,
  cnic text CHECK (cnic ~ '^[0-9]{13}$'),
  mobile text CHECK (mobile ~ '^[0-9]{11}$'),
  city text,
  UNIQUE (report_id, role)
);
CREATE INDEX IF NOT EXISTS ix_parties_cnic ON parties (cnic);
CREATE INDEX IF NOT EXISTS ix_parties_mobile ON parties (mobile);

CREATE TABLE IF NOT EXISTS alerts (
  id serial PRIMARY KEY,
  party_id int NOT NULL UNIQUE REFERENCES parties(id) ON DELETE CASCADE,
  matched_on text NOT NULL,
  seen boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION raise_alert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c boolean; m boolean;
BEGIN
  SELECT coalesce(bool_or(cnic = NEW.cnic), false),
         coalesce(bool_or(mobile = NEW.mobile), false)
    INTO c, m
    FROM parties
   WHERE role = 'fake' AND report_id <> NEW.report_id
     AND (cnic = NEW.cnic OR mobile = NEW.mobile);
  IF c OR m THEN
    INSERT INTO alerts (party_id, matched_on)
    VALUES (NEW.id, concat_ws(' + ', CASE WHEN c THEN 'CNIC' END,
                                     CASE WHEN m THEN 'Mobile' END))
    ON CONFLICT (party_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_alert ON parties;
CREATE TRIGGER trg_alert AFTER INSERT OR UPDATE OF cnic, mobile ON parties
FOR EACH ROW EXECUTE FUNCTION raise_alert();

-- person_key: own CNIC; else the single CNIC known for that mobile; else mobile
CREATE OR REPLACE VIEW entries AS
SELECT p.*, r.report_date, r.mill_name, r.bilty_no, r.vehicle_no, r.bags,
  coalesce(p.cnic,
    (SELECT min(x.cnic) FROM parties x WHERE x.mobile = p.mobile
      HAVING count(DISTINCT x.cnic) = 1),
    p.mobile, 'entry-' || p.id) AS person_key
FROM parties p JOIN reports r ON r.id = p.report_id;

-- Real purchases only; running total spans all years
CREATE OR REPLACE VIEW purchases AS
SELECT e.*, sum(coalesce(bags,0)) OVER (
         PARTITION BY person_key
         ORDER BY report_date NULLS LAST, report_id) AS till_date_total
FROM entries e WHERE role = 'real';
