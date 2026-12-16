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
  ('UKF21CS042', 'Demo Student', 'demo.student@example.invalid', 'scrypt$clearpass-demo-salt$40b8ed54d3700c8f7443a26e008d73d7b390b3bb543d819d7c213307e20d0a76df0b1a8e090c7ec7d8d4d89d99e997d1f9f87ce766b02e7afe3d2a9395eede18', 'student', 1, 'S8', '2021-2025'),
  ('FAC-CSE-01', 'Demo Faculty Advisor', 'demo.faculty@example.invalid', 'scrypt$clearpass-demo-salt$40b8ed54d3700c8f7443a26e008d73d7b390b3bb543d819d7c213307e20d0a76df0b1a8e090c7ec7d8d4d89d99e997d1f9f87ce766b02e7afe3d2a9395eede18', 'faculty_advisor', 1, NULL, NULL),
  ('HOD-CSE-01', 'Demo HOD', 'demo.hod@example.invalid', 'scrypt$clearpass-demo-salt$40b8ed54d3700c8f7443a26e008d73d7b390b3bb543d819d7c213307e20d0a76df0b1a8e090c7ec7d8d4d89d99e997d1f9f87ce766b02e7afe3d2a9395eede18', 'hod', 1, NULL, NULL)
ON CONFLICT (identifier) DO NOTHING;

-- Sample Cleared Request for Aarav Krishnan (UKF21CS042)
INSERT INTO clearance_requests (student_id, purpose, overall_status, certificate_token, issued_at)
SELECT id, 'End-Semester Examination', 'CLEARED', 'CP-UKF-2026-042-8F9A', CURRENT_TIMESTAMP
FROM users WHERE identifier = 'UKF21CS042'
ON CONFLICT (certificate_token) DO NOTHING;
