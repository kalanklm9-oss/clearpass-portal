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
  ('UKF21CS042', 'Aarav Krishnan', 'aarav.cs21@ukfcet.ac.in', 'demo1234', 'student', 1, 'S8', '2021-2025'),
  ('UKF21CS018', 'Diya Menon', 'diya.cs21@ukfcet.ac.in', 'demo1234', 'student', 1, 'S8', '2021-2025'),
  ('FAC-CSE-01', 'Prof. Meera Nair', 'meera.nair@ukfcet.ac.in', 'demo1234', 'faculty_advisor', 1, NULL, NULL),
  ('HOD-CSE-01', 'Dr. Vishnu Prasad', 'hod.cse@ukfcet.ac.in', 'demo1234', 'hod', 1, NULL, NULL),
  ('LIB-01', 'Ramesh Varma', 'librarian@ukfcet.ac.in', 'demo1234', 'library', NULL, NULL, NULL),
  ('LAB-CSE-01', 'Suresh Babu', 'lab.cse@ukfcet.ac.in', 'demo1234', 'lab', 1, NULL, NULL),
  ('ACC-01', 'Anitha Menon', 'accounts@ukfcet.ac.in', 'demo1234', 'accounts', NULL, NULL, NULL),
  ('SPT-01', 'Coach Rajesh Kumar', 'sports@ukfcet.ac.in', 'demo1234', 'sports', NULL, NULL, NULL),
  ('VP-01', 'Dr. S. Radhakrishnan', 'vp@ukfcet.ac.in', 'demo1234', 'vice_principal', NULL, NULL, NULL),
  ('PRIN-01', 'Dr. K. Jayakumar', 'principal@ukfcet.ac.in', 'demo1234', 'principal', NULL, NULL, NULL),
  ('ADM-01', 'College Admin', 'admin@ukfcet.ac.in', 'demo1234', 'admin', NULL, NULL, NULL),
  ('DEV-01', 'Nithesh S (Developer Admin)', 'nitheshs914@gmail.com', 'Nandhu@2008', 'developer', NULL, NULL, NULL)
ON CONFLICT (identifier) DO NOTHING;

-- Sample Cleared Request for Aarav Krishnan (UKF21CS042)
INSERT INTO clearance_requests (student_id, purpose, overall_status, certificate_token, issued_at)
SELECT id, 'End-Semester Examination', 'CLEARED', 'CP-UKF-2026-042-8F9A', CURRENT_TIMESTAMP
FROM users WHERE identifier = 'UKF21CS042'
ON CONFLICT (certificate_token) DO NOTHING;
