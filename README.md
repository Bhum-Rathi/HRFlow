# HRFlow — AI-Powered HR Management System

HRFlow is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) Human Resource Management System featuring role-based access control (**Admin/HR** and **Employee**), core HR workflows, and one responsible, decision-support AI feature: **AI Resume Screening**.

---

## Problem Statement

Growing teams and internships often manage employee records, department assignments, leave approvals, daily attendance, and resume reviews across scattered spreadsheets and email threads. HRFlow unifies these operations into one secure, auditable web application with real-time MongoDB analytics and structured, bias-aware AI resume analysis.

---

## Features

### Authentication & Authorization
- Secure login, employee self-registration, logout, and session hydration (`/auth/me`)
- Password hashing with `bcryptjs` (12 salt rounds; hashes excluded from queries by default)
- Stateless JWT authentication with role-based route protection (`hr` vs. `employee`)
- Public self-registration always assigns `employee` role (HR accounts are bootstrapped via `seed.js`)
- Automatic linking when an employee registers with an email already added by HR

### HR / Admin Portal
- **Dashboard**: Live KPIs aggregated from MongoDB (total/active employees, departments, pending/approved/rejected leaves, recent hires, recent leaves, department headcount breakdown)
- **Employee Management**: Full CRUD, search (name/email/code), department filter, individual profile view, duplicate email prevention, optional login account provisioning
- **Department Management**: CRUD, department head assignment, live `employeeCount` aggregation, safe deletion (`409 Conflict` when employees remain assigned)
- **Leave Management**: View/filter all requests, approve or reject pending requests (rejection requires a written reason)
- **Attendance Oversight**: View all attendance records, filter by employee or date, view summary metrics
- **AI Resume Screening**: Upload PDF resumes, validate file signature & size, extract text server-side, analyze via pluggable LLM adapter, view structured score breakdowns & skill gaps, search/filter screening history, securely download original PDFs via authenticated route, delete records + files

### Employee Portal
- **Dashboard**: Personal leave counts, today's attendance status, recent activity
- **My Profile**: View read-only employment details; update permitted personal contact info (`phone`, `address`)
- **Apply for Leave**: Casual Leave, Sick Leave, or Other; strict calendar date and overlapping-request validation
- **My Leave History**: Track pending/approved/rejected applications and HR rejection notes
- **My Attendance**: Daily check-in/check-out (duplicate & orphan actions blocked), automatic working hours calculation, history & summary

---

## Technology Stack

- **Frontend**: React 18, Vite 6, Tailwind CSS v4, React Router DOM 6, Axios, Lucide React
- **Backend**: Node.js 22 (ES Modules), Express.js 4, Helmet, CORS, Express Rate Limit, JWT, `bcryptjs`, Multer 2, `pdf-parse`
- **Database**: MongoDB with Mongoose 8
- **AI Integration**: Pluggable provider adapter pattern under `backend/services/ai/`, defaulting to **Google Gemini** via `@google/genai` (API keys stored exclusively in backend `.env`)

---

## Architecture Overview

```text
React + Vite + Tailwind (Axios + JWT Interceptor)
        │
        ▼
Express REST API (/api/v1)
  ├── Security: Helmet, CORS, Rate Limiting
  ├── Auth & RBAC Middleware (protect, authorize, requireEmployeeProfile)
  ├── Thin Controllers (standardized { success, message, data, meta } envelope)
  ├── Services:
  │     ├── pdfService.js (PDF magic-byte check + text extraction)
  │     └── ai/aiService.js (pluggable LLM facade + strict JSON validator)
  └── Centralized Error Handler
        │
        ├──► MongoDB (Mongoose: 6 collections)
        ├──► Protected Disk Storage (backend/uploads/resumes/ — never express.static)
        └──► External LLM API (Gemini default; server-side key only)
```

---

## Folder Structure

```text
hrflow/
├── backend/
│   ├── config/          # env.js, db.js
│   ├── controllers/     # auth, dashboard, employee, department, leave, attendance, resumeScreening
│   ├── middleware/      # authMiddleware, errorMiddleware, uploadMiddleware, validateMiddleware
│   ├── models/          # User, Employee, Department, LeaveRequest, Attendance, ResumeScreening
│   ├── routes/          # Modular Express routers mounted under /api/v1
│   ├── scripts/         # seed.js (idempotent HR admin & starter departments)
│   ├── services/        # pdfService.js, ai/{aiService.js, prompts.js, providers/geminiProvider.js}
│   ├── uploads/resumes/ # Gitignored; served only through authenticated HR endpoint
│   ├── utils/           # ApiError, apiResponse, asyncHandler, dateUtils, tokenUtils
│   ├── app.js           # Express app assembly
│   ├── server.js        # Env check, DB connect, listener, graceful shutdown
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # common/UI.jsx, screening/ScoreGauge.jsx
│   │   ├── context/     # AuthContext.jsx, ToastContext.jsx
│   │   ├── hooks/       # useAuth.js
│   │   ├── layouts/     # DashboardLayout.jsx
│   │   ├── pages/       # auth/, hr/, employee/
│   │   ├── routes/      # ProtectedRoute.jsx
│   │   ├── services/    # api.js + domain API modules
│   │   ├── utils/       # formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── postman/
│   └── HRFlow.postman_collection.json
├── .gitignore
└── README.md
```

---

## Database Collections

1. **User** — Credentials (`email` unique, bcrypt `password` hidden with `select: false`), `role` (`hr` | `employee`), `isActive`, `lastLoginAt`.
2. **Department** — Case-insensitive unique `name`, `description`, optional `head` ref to `Employee`.
3. **Employee** — Optional unique sparse `user` ref, unique `employeeCode` & `email`, `department` ref, `designation`, `joiningDate`, `status`, `address`.
4. **LeaveRequest** — `employee` ref, `leaveType`, `startDate`, `endDate`, `totalDays`, `reason`, `status`, `rejectionReason`, `reviewedBy` ref.
5. **Attendance** — Unique compound index `{ employee: 1, dateKey: 1 }` in `APP_TIMEZONE`, UTC `checkInTime` & `checkOutTime`, `totalHours`, `status`.
6. **ResumeScreening** — `screenedBy` ref, `candidateName`, `candidateEmail`, `originalFileName`, hidden `storedFileName`, job requirements, retention-tracked hidden `extractedText`, validated `analysis` & `scoreBreakdown`, `matchScore`, `aiProvider`, `aiModel`, `screenedAt`.

---

## API Endpoints (`/api/v1`)

| Module | Method | Path | Access | Description |
|---|---|---|---|---|
| Health | `GET` | `/health` | Public | API status, DB state, timezone, AI config flag |
| Auth | `POST` | `/auth/register` | Public | Register employee account |
| Auth | `POST` | `/auth/login` | Public | Login and issue JWT |
| Auth | `POST` | `/auth/logout` | Auth | Confirm logout |
| Auth | `GET` | `/auth/me` | Auth | Current user + linked employee profile |
| Dashboard | `GET` | `/dashboard/hr` | HR | Live HR analytics |
| Dashboard | `GET` | `/dashboard/employee` | Employee | Personal dashboard summary |
| Employees | `GET` | `/employees` | HR | List with `?search=`, `?department=`, `?status=` |
| Employees | `POST` | `/employees` | HR | Create employee (optional linked login account) |
| Employees | `GET` | `/employees/me` | Auth | Own employee profile |
| Employees | `PATCH` | `/employees/me` | Employee | Update `phone` & `address` only |
| Employees | `GET/PUT/DELETE` | `/employees/:id` | HR | View, update, or delete employee |
| Departments | `GET` | `/departments` | Auth | List with aggregated `employeeCount` |
| Departments | `POST/PUT/DELETE` | `/departments/:id` | HR | Create, update, or safe-delete department |
| Leaves | `POST` | `/leaves` | Employee | Apply for leave (overlap validated) |
| Leaves | `GET` | `/leaves/me` | Employee | Own leave history |
| Leaves | `GET` | `/leaves` | HR | All leave requests |
| Leaves | `PATCH` | `/leaves/:id/review` | HR | Approve or reject (reason required to reject) |
| Attendance | `POST` | `/attendance/check-in` | Employee | Daily check-in |
| Attendance | `POST` | `/attendance/check-out` | Employee | Daily check-out & hours calculation |
| Attendance | `GET` | `/attendance/me` | Employee | Today + personal history |
| Attendance | `GET` | `/attendance` | HR | All records with `?employee=`, `?date=` + summary |
| Screening | `POST` | `/resume-screenings` | HR | Multipart PDF upload (`resume`) + AI analysis |
| Screening | `GET` | `/resume-screenings` | HR | History with `?search=`, `?jobTitle=` |
| Screening | `GET` | `/resume-screenings/:id` | HR | Full screening report |
| Screening | `GET` | `/resume-screenings/:id/file` | HR | Authenticated PDF download/preview |
| Screening | `DELETE` | `/resume-screenings/:id` | HR | Delete DB record + PDF on disk |

---

## Setup & Running Locally

### Prerequisites
- Node.js `>= 20` (tested on `v22.18.0`)
- MongoDB (local server or MongoDB Atlas cluster)
- Google Gemini API key (only required for live AI Resume Screening)

### 1. Environment Variables
Copy both templates and fill in real values (never commit `.env`):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Generate a strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Required keys in `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hrflow
JWT_SECRET=<generated-secret>
AI_API_KEY=<your-gemini-api-key>
AI_MODEL=gemini-2.5-flash
CLIENT_URL=http://localhost:5173
```

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed Initial HR Admin & Starter Departments
```bash
cd backend
npm run seed
# Optional: include one demo employee profile (aarav.sharma@hrflow.local)
node scripts/seed.js --with-demo
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend && npm run dev
```

---

## AI Resume Screening Workflow & Responsible AI

1. HR uploads a `.pdf` resume alongside job title, description, required skills, and minimum experience.
2. Multer validates extension, MIME type, and file size (default 5 MB) and saves it with a randomized UUID filename under `backend/uploads/resumes/`.
3. `pdfService.js` verifies PDF magic bytes (`%PDF-`) and extracts readable text. Invalid, corrupted, spoofed, or scanned image-only PDFs are rejected (`400`) and deleted from disk.
4. `aiService.js` delegates to the configured adapter (`geminiProvider.js` using `@google/genai` with `responseMimeType: "application/json"` and `responseJsonSchema`).
5. Responses are strictly validated and sanitized (scores clamped `0–100`, duplicates removed, unavailable fields normalized to `"Not provided"`, malformed JSON mapped to `502`).
6. Results are saved in MongoDB with `storedFileName` and `extractedText` excluded from standard list payloads and tracked with `extractedTextExpiresAt`.

### Responsible AI Practices & Known Limitations
- **Decision-support only**: Scores are estimates; HR makes all final hiring decisions.
- **Bias mitigation**: System prompt explicitly prohibits evaluating age, gender, religion, ethnicity, nationality, disability, names, or photographs.
- **Transparent scoring**: Weighted rubric (Skills 45%, Experience 30%, Education 15%, Projects/Domain 10%) shown in every report.
- **Known limitations**:
  - Image-only/scanned PDFs cannot be parsed without OCR.
  - AI scores can vary slightly across model versions or phrased requirements; they should always be reviewed alongside the original PDF.
  - File storage currently uses local disk (`backend/uploads/resumes/`); cloud object storage (e.g., S3/GCS) is recommended for multi-instance production deployments.
  - Retention date (`extractedTextExpiresAt`) is recorded on every screening document; a scheduled purge job should be added in production to automatically null out expired text.

---

## Testing & Verification Status

Import `postman/HRFlow.postman_collection.json` into Postman, set `baseUrl` (`http://localhost:5000/api/v1`), and run the auth, CRUD, leave, attendance, and resume screening flows against a running MongoDB instance.

### Verified Automatically in This Environment
- **Frontend production build**: `npm run build` (`vite build`) compiled 1,671 modules cleanly (`dist/` generated in 3.15s).
- **Backend unit & route suite**:
  - `validateEnv()` catches missing `MONGO_URI` / `JWT_SECRET`
  - `User` `toJSON()` redacts `password`; `ResumeScreening` `toJSON()` redacts `storedFileName`
  - `parseAndValidateScreeningResult()` handles markdown fences, duplicate skills, score clamping (`0–100`), missing-field defaults (`"Not provided"`), weighted fallback scoring, and malformed JSON (`502`)
  - `pdfService` rejects spoofed non-PDF files via magic-byte check and extracts text from a real spec-valid PDF
  - `dateUtils` validates IST (`Asia/Kolkata`) date rollover, rejects invalid calendar dates, counts inclusive days, and checks overlap
  - All 8 protected route groups enforce `401` without a Bearer JWT; malformed JSON returns `400`; unknown routes return `404`

### Requires Live Local Services to Test End-to-End
- Full MongoDB persistence flows (registration, login, employee/department CRUD, safe delete `409`, leave overlap `409`, attendance check-in/out) require `MONGO_URI` connected to a running MongoDB server.
- Live AI resume screening requires a valid `AI_API_KEY` in `backend/.env`.

---

## Screenshots

_Add screenshots of Login, HR Dashboard, Employee Management, Leave Management, Attendance, and AI Resume Screening Report after running locally with MongoDB and Gemini configured._

---

## CodeZero (Code0) development workflow

CodeZero was used in VS Code to start repository exploration and architecture review. The following activities distinguish CodeZero interactions from independent application checks.

### 1. Git history inspection

Opened CodeZero's Git Tree view to inspect the project history. Independently checked the `main` branch and its `origin/main` tracking branch with Git. VS Code displayed the published commits after Git was available to the editor.

### 2. Repository onboarding

Selected the HRFlow checkout through CodeZero's Files view to add it to the repository graph. Independently confirmed that the project root contains the frontend and backend and is recognized by Git.

### 3. Architecture review

Submitted a CodeZero prompt asking for the MERN module structure and an end-to-end request trace. Independently followed the resume-screening page, Express route, controller and AI service to verify the feature's structure.

### 4. Application verification

Independently ran the local demo and checked HR sign-in and the dashboard in the browser. The dashboard displayed employee and department data from MongoDB. The testing section above describes additional verification and limitations.

## AI-Assisted Development Notes (Verified Activities)

1. **Architecture & Schema Separation**: Designed separate `User` and `Employee` collections with a sparse unique link, plus a unique `{ employee, dateKey }` compound index in `APP_TIMEZONE` to prevent duplicate daily check-ins.
2. **Relative Import Bug Caught During Verification**: Automated module smoke testing flagged a broken import depth (`../../` vs `../../../`) inside `backend/services/ai/providers/geminiProvider.js`, which was fixed and re-verified.
3. **Node 22 + `pdf-parse` Buffer Compatibility Fix**: Testing real PDF extraction surfaced a `bad XRef entry` error caused by passing a pooled Node `Buffer` to `pdf-parse@1.1.1`; copying to a standalone `Uint8Array(dataBuffer)` resolved extraction cleanly.
4. **Dependency Security Upgrade**: During `npm install`, `multer@1.4.5-lts.2` reported deprecation/vulnerabilities and was upgraded to `multer@^2.5.0`.
5. **Frontend Production Build Verification**: Verified React 18 + Vite 6 + Tailwind CSS v4 bundling cleanly with zero errors across all HR, Employee, Auth, and AI Screening routes.
