// Schema statements for the D1 database. Kept in sync with migrations/0001_init.sql.
// The Worker applies them lazily on the first API request (Sites hosting has no
// separate migration step); `wrangler d1 migrations apply DB --remote` is still
// the way to apply them on a normal Cloudflare deployment.
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    slot_start INTEGER NOT NULL,
    slot_end INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    agency TEXT NOT NULL,
    agency_size TEXT NOT NULL,
    ams TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    visitor_tz TEXT NOT NULL,
    manage_token_hash TEXT NOT NULL,
    ics_sequence INTEGER NOT NULL DEFAULT 0,
    reminder_sent INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_confirmed_slot
    ON bookings (slot_start)
    WHERE status = 'confirmed'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_manage_token_hash
    ON bookings (manage_token_hash)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_status_slot
    ON bookings (status, slot_start)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_reminders
    ON bookings (status, reminder_sent, slot_start)`,
  `CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    agency TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS suppression (
    email TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    source TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT NOT NULL,
    window_start INTEGER NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (key, window_start)
  )`,
  `CREATE TABLE IF NOT EXISTS workload_checks (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    answers TEXT NOT NULL,
    agency_size TEXT NOT NULL,
    state TEXT NOT NULL,
    lead_token TEXT,
    consent_text_version TEXT NOT NULL,
    consent_at INTEGER NOT NULL,
    base_weekly_hours REAL NOT NULL,
    redo_weekly_hours REAL NOT NULL,
    weekly_hours REAL NOT NULL,
    monthly_hours REAL NOT NULL,
    hourly_rate REAL NOT NULL,
    monthly_cost INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_workload_checks_email ON workload_checks (email)`,
  `CREATE INDEX IF NOT EXISTS idx_workload_checks_created ON workload_checks (created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_workload_checks_lead_token ON workload_checks (lead_token)`,
];
