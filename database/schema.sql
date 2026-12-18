-- ClearPass Digital No-Dues & Clearance Portal
-- Database Schema (PostgreSQL / MySQL compatible)

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  identifier VARCHAR(40) UNIQUE NOT NULL, -- Admission No or Staff ID
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(40) NOT NULL, -- student, faculty_advisor, hod, library, lab, accounts, sports, vice_principal, principal, admin, developer
  department_id INT REFERENCES departments(id),
  semester VARCHAR(20),
  batch VARCHAR(30),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clearance_requests (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose VARCHAR(80) NOT NULL, -- Examination, Graduation, Transfer
  overall_status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, CLEARED, HOLD
  certificate_token VARCHAR(64) UNIQUE,
  issued_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clearance_approvals (
  id SERIAL PRIMARY KEY,
  request_id INT NOT NULL REFERENCES clearance_requests(id) ON DELETE CASCADE,
  authority_role VARCHAR(40) NOT NULL, -- faculty_advisor, library, lab, sports, accounts, hod, principal
  officer_id INT REFERENCES users(id),
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, CLEARED, FLAGGED
  due_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  remarks TEXT,
  verified_at TIMESTAMP,
  UNIQUE (request_id, authority_role)
);

CREATE TABLE IF NOT EXISTS disputes (
  id SERIAL PRIMARY KEY,
  approval_id INT NOT NULL REFERENCES clearance_approvals(id) ON DELETE CASCADE,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- OPEN, WAIVED, REJECTED
  resolved_by INT REFERENCES users(id),
  resolution_note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_id INT REFERENCES users(id),
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(40),
  target_id INT,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Supabase PostgREST permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE clearance_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE clearance_approvals DISABLE ROW LEVEL SECURITY;
ALTER TABLE disputes DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;
