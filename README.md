# ClearPass — Digital No-Dues & Clearance Portal

**UKF College of Engineering & Technology (Autonomous), Parippally, Kollam**

ClearPass brings students, department staff, HODs, and college administrators into one unified approval workflow for examination, graduation, and transfer clearances, culminating in a digitally verified **No-Due Slip with Official College Seal** (`nodue-slip.html`).

---

## Sample Users (Demo Credentials)

| Role | ID / Identifier | Name | Dashboard |
| :--- | :--- | :--- | :--- |
| Student | `UKF21CS042` | Aarav Krishnan | `student.html` |
| Faculty Advisor | `FAC-CSE-01` | Prof. Meera Nair | `faculty-advisor.html` |
| HOD | `HOD-CSE-01` | Dr. Vishnu Prasad | `hod.html` |
| Library Staff | `LIB-01` | Ramesh Varma | `library.html` |
| Lab Staff | `LAB-CSE-01` | Suresh Babu | `lab.html` |
| Accounts & Finance | `ACC-01` | Anitha Menon | `accounts.html` |
| Sports Staff | `SPT-01` | Coach Rajesh Kumar | `sports.html` |
| Vice Principal | `VP-01` | Dr. S. Radhakrishnan | `vice-principal.html` |
| Principal | `PRIN-01` | Dr. K. Jayakumar | `principal.html` |
| Admin Console | `ADM-01` | College Admin | `admin.html` |
| Developer Admin | `nitheshs914@gmail.com` (`Nandhu@2008`) | Nithesh S | `developer.html` |

---

## Quick Deployment

### Option 1: Static Hosting (Vercel, Netlify, GitHub Pages, or Local)
Serve the root folder (`index.html`, `nodue-slip.html`, all role HTML files, `css/`, `js/`, `assets/`):
```bash
python -m http.server 8095
```
Open `http://localhost:8095/index.html`.

### Option 2: Full-Stack (Node.js + PostgreSQL)
1. Create the database and run the schema + sample seed data:
   ```bash
   psql -U postgres -d clearpass -f database/schema.sql
   psql -U postgres -d clearpass -f database/seed.sql
   ```
2. Configure `backend/.env` with your `DATABASE_URL` and `PORT`.
3. Install dependencies and start the server:
   ```bash
   cd backend
   npm install
   npm start
   ```
   The server serves both the frontend and `/api/clearance` endpoints at `http://localhost:5000`.
