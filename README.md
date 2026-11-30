# Student Management System (LMS)

## 1. Project Overview

The Student Management System (LMS) is a full-stack MERN application for managing academic records across three roles: Administrator, Faculty, and Student. The backend provides REST APIs for authentication, student and faculty records, courses, faculty-course assignments, and student course enrollments. The React frontend provides role-based dashboards and management interfaces.

This repository contains one Express/MongoDB backend and one Vite/React frontend.

## 2. Main Features

### Authentication and Profiles
- Student self-registration.
- Login for students, faculty, and administrators.
- JWT-based authenticated sessions.
- Logged-in user profile retrieval.
- Role-specific profile updates.
- Administrator-controlled student and faculty identifiers.

### Administrator Features
- Role-aware dashboard with student, faculty, and course counts.
- Student list with search.
- Student create, edit, and delete operations.
- Faculty list with search.
- Faculty create, edit, and delete operations.
- Course list with search.
- Course create, edit, and delete operations.
- Active and inactive course status management.
- Faculty-course assignment create, edit, and remove operations.

### Faculty Features
- Role-aware dashboard.
- Read-only student list.
- View courses assigned by an administrator.
- Open assigned-course details.
- View students enrolled in an assigned course.
- Update permitted faculty profile fields.

### Student Features
- Role-aware dashboard.
- Public student account registration.
- Browse active courses.
- Enroll once in an active course.
- View enrolled courses.
- Open enrolled-course details and assigned instructor information.
- Update permitted student profile fields.

### Data Integrity
- Duplicate student email, phone, and enrollment numbers are prevented.
- Duplicate faculty email and employee IDs are prevented.
- Duplicate faculty-course assignments are prevented.
- Duplicate student-course enrollments are prevented.
- Courses with assignment or enrollment records cannot be deleted.
- Faculty with course assignments cannot be deleted.
- Students with enrollment history cannot be deleted.

The current implementation does not provide grades, attendance, fee management, announcements, or timetable functionality.

## 3. Technology Stack

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose 9
- JSON Web Tokens
- bcryptjs
- dotenv
- CORS

### Frontend
- React 19
- React Router DOM
- Vite 8
- Tailwind CSS 4
- Axios
- react-hook-form
- Oxlint

### Testing
- Node.js integration test script using MongoDB, Mongoose, JWT, and native Fetch.
- Vite production build.
- Oxlint frontend linting.

## 4. Frontend and Backend Architecture

### Backend Architecture

The backend entry point is `index.js`. It creates an Express application, enables CORS for the configured local frontend origins, parses JSON requests, mounts route modules, and connects to MongoDB before starting the HTTP server.

The backend is organized into:
- `routes/`: HTTP endpoint definitions.
- `controllers/`: request handling and database operations.
- `models/`: Mongoose schemas and indexes.
- `middleware/`: JWT authentication, role authorization, and request validation.
- `config/`: MongoDB connection setup.
- `utils/`: shared validation utilities.

Protected API requests must include a bearer token:

```http
Authorization: Bearer <jwt-token>
```

### Frontend Architecture

The frontend entry point is `lms-frontend/src/main.jsx`. `App.jsx` defines protected and role-based React Router routes.

The frontend is organized into:
- `src/pages/`: login, registration, dashboards, profiles, and role-specific pages.
- `src/components/`: reusable layout, table, modal, form, navigation, and route protection components.
- `src/context/`: authentication state and current-user handling.
- `src/api/`: Axios API functions and the shared HTTP instance.

The shared Axios instance reads the JWT from browser local storage and sends it as a bearer authorization header. It also removes the saved token and emits an unauthorized event after a `401` response.

## 5. User Roles and Permissions

| Capability | Admin | Faculty | Student |
|---|---:|---:|---:|
| Public self-registration | No | No | Yes |
| Login and profile retrieval | Yes | Yes | Yes |
| Dashboard statistics | Student, faculty, and course counts | Student count and assigned courses | Available and enrolled course counts |
| Student management | Create, view, edit, delete | View list and eligible student details | View own record only |
| Faculty management | Create, view, edit, delete | View faculty records | View faculty records |
| Course management | Create, view, edit, delete | Create and edit courses; view assigned catalog behavior | View active courses |
| Course assignments | Create, view, edit, remove | View own assignments only | Not authorized |
| Course enrollment | Not authorized | Not authorized | Enroll and view own enrollments |
| Profile updates | Permitted admin profile fields | Permitted faculty profile fields | Phone and address |

Permitted profile fields are enforced by both frontend and backend logic.

## 6. Database Overview

MongoDB is accessed through Mongoose. The database contains the following collections/documents:

| Model | Purpose | Important Fields |
|---|---|---|
| `Student` | Student accounts and academic profiles | Name, email, phone, date of birth, address, enrollment number, department, semester, status |
| `Faculty` | Faculty and administrator accounts | Name, email, employee ID, department, specialization, experience, role |
| `Course` | Course catalog records | Course name, course code, department, semester, credits, description, status |
| `CourseAssignment` | Faculty-course relationships | Faculty reference, course reference |
| `Enrollment` | Student-course relationships | Student reference, course reference |

Both `CourseAssignment` and `Enrollment` use compound unique indexes to prevent duplicate relationships. Models that maintain timestamps have `createdAt` and `updatedAt` fields.

Student status values are `Active`, `Inactive`, and `Graduated`. Course status values are `Active` and `Inactive`. Deactivated courses are hidden from the student catalog and cannot receive new enrollments.

## 7. Project Folder Structure

```text
LMS/
├── config/
│   └── db.js
├── controllers/
│   ├── authControllers.js
│   ├── courseAssignmentController.js
│   ├── courseController.js
│   ├── enrollmentController.js
│   ├── facultyController.js
│   └── studentController.js
├── lms-frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   └── package.json
├── middleware/
│   ├── authMiddleware.js
│   ├── courseValidation.js
│   └── validationMiddleware.js
├── models/
│   ├── CourseAssignment.js
│   ├── Courses.js
│   ├── Enrollment.js
│   ├── Faculty.js
│   └── Student.js
├── routes/
│   ├── assignmentRoutes.js
│   ├── authRoutes.js
│   ├── courseRoutes.js
│   ├── enrollmentRoutes.js
│   ├── facultyRoutes.js
│   └── studentRoutes.js
├── scripts/
│   ├── createAdmin.js
│   └── testCourseWorkflow.js
├── utils/
│   └── validation.js
├── createAdmin.js
├── index.js
├── package.json
├── startTest.js
└── README.md
```

## 8. Installation and Setup Instructions

### Prerequisites
- Node.js
- npm
- A reachable MongoDB database

No specific Node.js or MongoDB version is declared in the repository, so use a currently supported Node.js release and a compatible MongoDB deployment.

### 1. Install backend dependencies

From the repository root:

```bash
npm install
```

### 2. Install frontend dependencies

From the repository root:

```bash
cd lms-frontend
npm install
cd ..
```

### 3. Configure environment variables

Create the required local environment files as described in the next section. Keep secrets out of source control.

### 4. Provision an administrator

After configuring the root environment variables:

```bash
npm run create-admin
```

The provisioning script creates an administrator only when no existing administrator account is found.

## 9. Environment Variable Configuration

Never commit real credentials. The examples below use placeholders only.

### Backend `.env`

Create a `.env` file in the repository root:

```dotenv
PORT=5000
MONGO_URI=<mongodb-connection-string>
JWT_SECRET=<random-long-secret>
JWT_EXPIRES_IN=1d
ADMIN_NAME=<administrator-name>
ADMIN_EMAIL=<administrator-email>
ADMIN_PASSWORD=<strong-administrator-password>
ADMIN_EMPLOYEE_ID=<administrator-employee-id>
```

- `PORT` is optional and defaults to `5000`.
- `MONGO_URI` identifies the MongoDB deployment and database.
- `JWT_SECRET` signs and verifies JWT authentication tokens.
- `JWT_EXPIRES_IN` optionally defines token lifetime.
- `ADMIN_*` variables are used only by the administrator provisioning script.

### Frontend `lms-frontend/.env`

```dotenv
VITE_API_URL=<backend-api-base-url>
```

For a standard local setup, use:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

The frontend also falls back to `http://localhost:5000/api` when `VITE_API_URL` is not configured.

### Test environment `.env.test`

The backend integration test uses a `.env.test` file in the repository root:

```dotenv
MONGO_URI=<mongodb-connection-string-for-LMS_Test>
JWT_SECRET=<test-only-jwt-secret>
PORT=<test-backend-port>
```

The integration test refuses to run unless the database name is exactly `LMS_Test`. It creates uniquely named test records and cleans up only records it created.

## 11. How to Run the Frontend and Backend

### Run the backend

From the repository root:

```bash
npm run dev
```

For a normal backend process without the development watcher:

```bash
npm start
```

There is no `start` script currently defined in `package.json`; `npm run dev` is the repository's configured development command.

### Run the test backend

From the repository root:

```bash
npm run start:test
```

The test server loads `.env.test` and defaults to the port configured there.

### Run the frontend

In a second terminal:

```bash
cd lms-frontend
npm run dev
```

Vite will print the local frontend URL. The frontend is configured for local origins `http://localhost:5173` and `http://127.0.0.1:5173` in the backend CORS configuration.

## 12. API Routes Overview

All protected routes require `Authorization: Bearer <jwt-token>`.

### Authentication

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a student |
| POST | `/api/auth/login` | Public | Authenticate a user |
| GET | `/api/auth/me` | Authenticated | Retrieve current user |
| PUT | `/api/auth/me` | Authenticated | Update permitted profile fields |

### Students

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/students` | Faculty, Admin | List students |
| POST | `/api/students` | Faculty, Admin | Create a student |
| GET | `/api/students/:id` | Student, Faculty, Admin | Retrieve a student record with role restrictions |
| PUT | `/api/students/:id` | Faculty, Admin | Update a student |
| DELETE | `/api/students/:id` | Faculty, Admin | Delete an eligible student |
| PUT | `/api/students/me` | Student | Update permitted own-profile fields |

### Faculty

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/faculty/faculty` | Student, Faculty, Admin | List faculty |
| GET | `/api/faculty/faculty/:id` | Student, Faculty, Admin | Retrieve faculty details |
| POST | `/api/faculty/faculty` | Admin, Faculty | Create a faculty account |
| PUT | `/api/faculty/faculty/me` | Faculty | Update permitted own-profile fields |
| PUT | `/api/faculty/faculty/:id` | Admin | Update a faculty account |
| DELETE | `/api/faculty/faculty/:id` | Admin | Delete an eligible faculty account |

### Courses

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/courses` | Student, Faculty, Admin | List visible courses |
| GET | `/api/courses/:id` | Student, Faculty, Admin | Retrieve course details |
| POST | `/api/courses` | Admin, Faculty | Create a course |
| PUT | `/api/courses/:id` | Admin, Faculty | Update a course |
| DELETE | `/api/courses/:id` | Admin | Delete an unlinked course |

Students receive active courses. Faculty receive courses assigned to their account. Administrators receive the complete course list, including inactive courses.

### Faculty-Course Assignments

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/assignments` | Admin, Faculty | List assignments; faculty receive only their own assignments |
| POST | `/api/assignments` | Admin | Assign a course to faculty |
| PUT | `/api/assignments/:id` | Admin | Update an assignment |
| DELETE | `/api/assignments/:id` | Admin | Remove an assignment |

### Enrollments

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/enrollments/me` | Student | List own course enrollments |
| POST | `/api/enrollments` | Student | Enroll in an active course |

## 13. Testing Instructions

### Backend integration test

From the repository root:

```bash
npm test
```

This runs `scripts/testCourseWorkflow.js` against `.env.test`. The test verifies authentication, role permissions, student/course/faculty operations, assignments, enrollments, inactive-course behavior, duplicate prevention, and deletion constraints.

The script explicitly refuses to run unless the configured database name is `LMS_Test`. It tracks every record it creates and removes only those tracked records in its cleanup phase.

Do not point `.env.test` at a production or original application database.

### Frontend production build

From `lms-frontend`:

```bash
npm run build
```

### Frontend lint

From `lms-frontend`:

```bash
npm run lint
```

### Git whitespace check

From the repository root:

```bash
git diff --check
```

Browser-based verification should use the LMS test frontend and backend with controlled test accounts and test data. Test records should be cleaned up only after their exact identity and relationships have been confirmed.

## 14. Future Scope

The following are potential enhancements rather than existing functionality:

- Grade and academic performance management.
- Attendance tracking.
- Fee and payment management.
- Academic timetable and scheduling.
- Email or SMS notifications.
- Password reset and account recovery.
- Refresh-token support and improved session management.
- Profile image uploads.
- Pagination and server-side filtering for large datasets.
- Automated unit, component, end-to-end, and accessibility tests.
- Centralized logging and application monitoring.
- Docker-based local and deployment setup.
- Production hosting configuration and CI/CD pipelines.
- Role-aware audit history.
