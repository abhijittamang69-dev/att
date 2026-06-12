# Staff Attendance System

A full-stack staff attendance management application with role-based access control.

## Features

- **Employee Check-in/Check-out**: Self-service attendance tracking
- **Role-Based Access**: Administrator, Coordinator, and Employee roles
- **Manual Attendance**: Administrator and Coordinators can manually add/edit attendance records
- **User Management**: Administrator can create, edit, and manage all user accounts
- **Attendance History**: Filter by date, employee, and status with CSV export
- **Real-time Dashboard**: Live attendance overview for administrators and coordinators

## Tech Stack

- **Backend**: Node.js, Express, MongoDB (Mongoose)
- **Frontend**: React, Tailwind CSS, Lucide Icons
- **Authentication**: JWT with bcrypt
- **Deployment**: Render (Backend) + Vercel (Frontend) + MongoDB Atlas

## Default Login

| Email | Password | Role |
|-------|----------|------|
| administrator@company.com | admin123 | Administrator |

## Setup Instructions

### 1. Clone and Install

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment Variables

Create `backend/.env`:
```
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Run Locally

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm start
```

### 4. Deploy

- **Backend**: Push to GitHub, connect to Render
- **Frontend**: Push to GitHub, connect to Vercel
- **Database**: Create free cluster on MongoDB Atlas

## API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/auth/login | Public | Login |
| GET | /api/auth/me | Any | Get current user |
| POST | /api/users | Administrator | Create user |
| GET | /api/users | Admin/Coordinator | List users |
| POST | /api/attendance/check-in | Employee | Self check-in |
| POST | /api/attendance/check-out | Employee | Self check-out |
| POST | /api/attendance/manual | Admin/Coordinator | Manual entry |
| GET | /api/attendance | All (filtered) | Get records |

## License

MIT