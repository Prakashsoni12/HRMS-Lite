# HRMS Lite — Human Resource Management System

A lightweight, production-ready HR management system for tracking employees and daily attendance.

---

## Live Links

| Resource | URL |
|---|---|
| **Frontend** | _(deploy to Vercel — see below)_ |
| **Backend API** | _(deploy to Render — see below)_ |
| **GitHub** | _(add your repo URL here)_ |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router v6, Axios |
| **Backend** | Python 3.12, Django 5.0, Django REST Framework |
| **Database** | SQLite (development) / PostgreSQL (production-ready) |
| **Deployment** | Vercel (frontend), Render (backend) |
| **Fonts** | DM Sans + DM Mono (Google Fonts) |

---

## Features

### Core
- **Employee Management** — Add, view, delete employees with ID, name, email, department
- **Attendance Tracking** — Mark Present/Absent per employee per date
- **Validation** — Duplicate employee ID/email checks, required fields, valid email format
- **Error Handling** — Proper HTTP status codes, meaningful error messages

### Bonus
- **Dashboard** — Total employees, today's present/absent/unmarked counts, 7-day attendance trend chart, department breakdown
- **Date Range Filtering** — Filter attendance records by start/end date
- **Present Days Counter** — Total present days displayed per employee
- **Per-Employee Attendance View** — Dedicated page with attendance history and stats

---

## Project Structure

```
hrms-lite/
├── backend/
│   ├── hrms/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── api/
│   │   ├── models.py       # Employee, Attendance models
│   │   ├── serializers.py  # DRF serializers with validation
│   │   ├── views.py        # API endpoints
│   │   ├── urls.py
│   │   └── exceptions.py   # Custom error handler
│   ├── manage.py
│   ├── requirements.txt
│   └── render.yaml
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── pages/
    │   │   ├── Dashboard.jsx      # Summary + charts
    │   │   ├── Employees.jsx      # Employee list + add/delete
    │   │   ├── EmployeeDetail.jsx # Per-employee attendance
    │   │   └── Attendance.jsx     # Global attendance log
    │   ├── utils/
    │   │   └── api.js             # Axios API client
    │   ├── hooks/
    │   │   └── useApi.js          # Custom data-fetching hooks
    │   ├── App.jsx                # Router + sidebar layout
    │   ├── index.css              # Global design system
    │   └── index.js
    ├── package.json
    └── vercel.json
```

---

## API Endpoints

### Employees
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/employees/` | List all employees (supports `?search=`, `?department=`) |
| `POST` | `/api/employees/` | Create employee |
| `GET` | `/api/employees/:id/` | Get single employee |
| `PATCH` | `/api/employees/:id/` | Update employee |
| `DELETE` | `/api/employees/:id/` | Delete employee (cascades attendance) |
| `GET` | `/api/employees/:id/attendance/` | Get employee with attendance records |

### Attendance
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/attendance/` | List records (supports `?date=`, `?start_date=`, `?end_date=`, `?status=`, `?employee=`) |
| `POST` | `/api/attendance/` | Mark attendance |
| `PATCH` | `/api/attendance/:id/` | Update record |
| `DELETE` | `/api/attendance/:id/` | Delete record |

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard/` | Summary stats + 7-day trend |

### Response Format
All responses follow a consistent structure:
```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": { "message": "...", "fields": { ... } } }
```

---

## Local Development

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# (Optional) Load sample data
python manage.py shell -c "
from api.models import Employee
import datetime
employees = [
    ('EMP-001', 'Alice Johnson', 'alice@company.com', 'Engineering'),
    ('EMP-002', 'Bob Smith', 'bob@company.com', 'Design'),
    ('EMP-003', 'Carol White', 'carol@company.com', 'Product'),
]
for eid, name, email, dept in employees:
    Employee.objects.get_or_create(employee_id=eid, defaults={'full_name': name, 'email': email, 'department': dept})
print('Sample data loaded!')
"

# Start server
python manage.py runserver
# API available at http://localhost:8000/api/
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure API URL
cp .env.example .env
# Edit .env: REACT_APP_API_URL=http://localhost:8000/api

# Start dev server
npm start
# App available at http://localhost:3000
```

---

## Deployment

### Backend → Render

1. Push `backend/` folder to a GitHub repository
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo, set **Root Directory** to `backend`
4. **Build Command:** `pip install -r requirements.txt && python manage.py migrate`
5. **Start Command:** `gunicorn hrms.wsgi:application --bind 0.0.0.0:$PORT`
6. Add environment variables:
   - `SECRET_KEY` = (generate a random string)
   - `DEBUG` = `False`
7. Deploy — note the URL (e.g. `https://hrms-lite-api.onrender.com`)

### Frontend → Vercel

1. Push `frontend/` folder to GitHub (can be same repo)
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import repo, set **Root Directory** to `frontend`
4. Add environment variable:
   - `REACT_APP_API_URL` = `https://your-render-url.onrender.com/api`
5. Deploy → get live URL

---

## Assumptions & Limitations

- **Single admin** — No authentication/multi-user support (out of scope)
- **SQLite** — Used for simplicity; switch to PostgreSQL in production by updating `DATABASES` in `settings.py`
- **No bulk attendance** — Attendance is marked one record at a time
- **Date constraint** — Attendance cannot be marked for future dates
- **Unique constraint** — One attendance record per employee per date (update via PATCH)
- **CORS** — Currently allows all origins (`CORS_ALLOW_ALL_ORIGINS = True`); restrict in production
- **Fonts** — Requires internet connection to load Google Fonts

---

## Design Decisions

- **Dark theme** — Professional, modern aesthetic using a custom CSS design system
- **Consistent API responses** — All endpoints return `{ success, data }` or `{ success, error }` for predictable frontend handling
- **Cascade deletes** — Deleting an employee removes all their attendance records (by design)
- **Modular components** — Pages are self-contained with inline reusable sub-components
- **Optimistic UI** — Toast notifications for immediate feedback without page reloads
