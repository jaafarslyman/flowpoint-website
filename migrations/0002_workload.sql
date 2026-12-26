-- FlowPoint AI Certificate Workload Check submissions.
-- Apply with: wrangler d1 migrations apply DB --remote
-- One row per submitted check. Kept in sync with worker/schema.ts.

CREATE TABLE IF NOT EXISTS workload_checks (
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
);

CREATE INDEX IF NOT EXISTS idx_workload_checks_email
  ON workload_checks (email);

CREATE INDEX IF NOT EXISTS idx_workload_checks_created
  ON workload_checks (created_at);

CREATE INDEX IF NOT EXISTS idx_workload_checks_lead_token
  ON workload_checks (lead_token);
