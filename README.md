# Course Material Sharing Portal

A full-stack web application that lets **lecturers** publish course materials and **students** enroll in courses and download those materials.

Built for the **BIT L4 Client–Server Programming** project.

---

## Features

### Lecturer
- Register / log in as a Lecturer
- Create and manage courses (code, title, description)
- Upload files per course (PDF, Word, PowerPoint, ZIP, etc. — up to 25 MB)
- View enrolled students per course
- Dashboard with stats: courses taught, materials shared, enrolled students
- Analytics page: per-course breakdown and download counts
- Quick upload from the sidebar

### Student
- Register / log in as a Student
- Browse all available courses
- Enroll in and unenroll from courses
- Download materials from enrolled courses
- My Courses — view all enrolled courses at a glance
- Materials — all files from enrolled courses in one searchable list
- Saved — bookmark materials for quick access (stored locally)
- Announcements — latest materials added to enrolled courses

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios, Vite |
| Backend | Node.js, Express 4 |
| Database | MySQL (via Prisma ORM) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| File uploads | Multer (stored on server disk) |
| Styling | Plain CSS (custom design system) |

---

## Project Structure

```
course-portal/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma   # Database schema
│   │   └── seed.js         # Demo data seeder
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js      # POST /api/auth/register|login, GET /api/auth/me
│   │   │   ├── courses.js   # CRUD courses, enroll/unenroll, upload materials
│   │   │   └── materials.js # Download, delete, stats, recent list
│   │   ├── db.js            # Prisma client singleton
│   │   ├── index.js         # Express app entry point
│   │   └── middleware.js    # JWT auth guard + role guard
│   ├── uploads/             # Uploaded files (git-ignored)
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Layout.jsx     # App shell with role-aware sidebar navigation
    │   │   └── AuthShell.jsx  # Login / register page wrapper
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Courses.jsx       # Browse & search all courses
    │   │   ├── CourseDetail.jsx  # Course page: enroll, materials, upload
    │   │   ├── MyCourses.jsx     # Enrolled / owned courses
    │   │   ├── Upload.jsx        # (Lecturer) Quick upload
    │   │   ├── Students.jsx      # (Lecturer) Student roster
    │   │   ├── Analytics.jsx     # (Lecturer) Stats & downloads
    │   │   ├── Materials.jsx     # (Student) All materials
    │   │   ├── Saved.jsx         # (Student) Bookmarked materials
    │   │   ├── Announcements.jsx # (Student) New materials feed
    │   │   ├── Login.jsx
    │   │   └── Register.jsx
    │   ├── api.js          # Axios instance + helpers
    │   ├── auth.jsx        # AuthContext provider
    │   ├── App.jsx         # Route definitions
    │   └── styles.css      # Global styles
    └── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- MySQL server running locally

### 1. Clone the repository

```bash
git clone https://github.com/iradukundaepiphanie/course-portal.git
cd course-portal
```

### 2. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and set your MySQL credentials:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/course_portal"
JWT_SECRET="any-long-random-string"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

### 3. Set up the database and seed demo data

```bash
cd backend
npm install
npm run setup
```

This runs `prisma generate` + `prisma db push` + the seed script.

**Demo accounts (password: `password123`)**

| Role | Email |
|---|---|
| Lecturer | lecturer@demo.com |
| Lecturer | lecturer2@demo.com |
| Student | student@demo.com |
| Student | student2@demo.com |

### 4. Start the backend

```bash
# inside /backend
npm run dev
# → API running on http://localhost:5000
```

### 5. Start the frontend

```bash
cd ../frontend
npm install
npm run dev
# → App running on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## API Endpoints

### Auth — `/api/auth`
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Create account |
| POST | `/login` | Sign in, returns JWT |
| GET | `/me` | Get current user (requires JWT) |

### Courses — `/api/courses` *(all require JWT)*
| Method | Path | Description |
|---|---|---|
| GET | `/` | List courses (supports `?q=` search, `?scope=mine`) |
| POST | `/` | Create course (Lecturer only) |
| GET | `/:id` | Course detail + materials list |
| DELETE | `/:id` | Delete course (owner only) |
| POST | `/:id/enroll` | Enroll (Student only) |
| DELETE | `/:id/enroll` | Unenroll (Student only) |
| POST | `/:id/materials` | Upload file to course (Lecturer only) |

### Materials — `/api/materials` *(all require JWT)*
| Method | Path | Description |
|---|---|---|
| GET | `/` | Recent materials (own uploads or enrolled courses) |
| GET | `/stats/summary` | Dashboard stats |
| GET | `/:id/download` | Download file (enrolled students / lecturers) |
| DELETE | `/:id` | Delete material (uploader only) |

---

## Database Schema

```
User        id, name, email, password, role (STUDENT|LECTURER), createdAt
Course      id, code, title, description, lecturerId → User, createdAt
Enrollment  userId → User, courseId → Course  [composite PK]
Material    id, title, description, filename, originalName, mimetype, size,
            downloads, courseId → Course, uploaderId → User, createdAt
```

---

## Author

**IRADUKUNDAEPIPHANIE** — BIT L4, Client-Server Programming Project
