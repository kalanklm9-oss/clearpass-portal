-- ClearPass Sample Seed Data
-- Run after database/schema.sql

INSERT INTO departments (code, name) VALUES
  ('CSE', 'Computer Science & Engineering'),
  ('ECE', 'Electronics & Communication Engineering'),
  ('ME', 'Mechanical Engineering'),
  ('CE', 'Civil Engineering'),
  ('EEE', 'Electrical & Electronics Engineering')
ON CONFLICT (code) DO NOTHING;

INSERT INTO users (identifier, full_name, email, password_hash, role, department_id, semester, batch) VALUES
  ('UKF21CS042', 'Demo Student', 'demo.student@example.invalid', 'REPLACE_WITH_BCRYPT_HASH', 'student', 1, 'S8', '2021-2025'),
  ('FAC-CSE-01', 'Demo Faculty Advisor', 'demo.faculty@example.invalid', 'REPLACE_WITH_BCRYPT_HASH', 'faculty_advisor', 1, NULL, NULL),
  ('HOD-CSE-01', 'Demo HOD', 'demo.hod@example.invalid', 'REPLACE_WITH_BCRYPT_HASH', 'hod', 1, NULL, NULL)
ON CONFLICT (identifier) DO NOTHING;

-- Sample Cleared Request for Aarav Krishnan (UKF21CS042)
INSERT INTO clearance_requests (student_id, purpose, overall_status, certificate_token, issued_at)
SELECT id, 'End-Semester Examination', 'CLEARED', 'CP-UKF-2026-042-8F9A', CURRENT_TIMESTAMP
FROM users WHERE identifier = 'UKF21CS042'
ON CONFLICT (certificate_token) DO NOTHING;
