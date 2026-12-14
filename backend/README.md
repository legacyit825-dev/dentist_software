# Dentist App Backend

Django REST API for a multi-tenant dental clinic management system.
Authentication uses JWT, data is clinic-scoped, and API documentation is
generated with drf-spectacular.

## Stack

- Python 3.14 (tested), Django 6.1, Django REST Framework 3.18
- MySQL 8.x (PyMySQL driver)
- SimpleJWT, drf-spectacular, django-cors-headers

## Prerequisites

- Python 3.14+
- MySQL 8+
- Git

## Setup

Run the commands below from the repository root.

### 1. Create and activate a virtual environment

Windows:

```bash
python -m venv .venv
source .venv\Scripts\activate
```

macOS / Linux:

```bash
python -m venv .venv
source .venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Create the MySQL database

```sql
CREATE DATABASE dentist_app CHARACTER SET utf8mb4;
```

The configured MySQL user needs privileges to create and alter tables in that
database.

### 4. Configure environment variables

Copy the example file and edit it:

Windows:

```bash
copy .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

At minimum, set:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-long-random-string
DB_NAME=dentist_app
DB_USER=root
DB_PASSWORD=
DB_HOST=127.0.0.1
DB_PORT=3306
```

### 5. Run migrations

```bash
cd backend
python manage.py migrate
```

This also seeds the built-in roles, permissions and subscription plans.

### 6. Load demo data (optional)

```bash
python manage.py seed_demo
```

The command is idempotent and can be run again safely. Default accounts:

| Role | Email | Password |
| --- | --- | --- |
| Clinic admin | `admin@demo.local` | `DemoPass123!` |
| Dentist | `dentist@demo.local` | `DemoPass123!` |
| Receptionist | `reception@demo.local` | `DemoPass123!` |


### 7. Start the development server

```bash
python manage.py runserver
```

Useful URLs:

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:8000/v1/` | API base path |
| `http://127.0.0.1:8000/v1/docs/` | Swagger UI |
| `http://127.0.0.1:8000/v1/redoc/` | ReDoc |
| `http://127.0.0.1:8000/v1/schema/` | OpenAPI schema |
| `http://127.0.0.1:8000/v1/utils/errors/` | Error code reference |
| `http://127.0.0.1:8000/healthz/` | Health check |
| `http://127.0.0.1:8000/admin/` | Django admin |

API documentation is enabled when `DJANGO_DEBUG=True`. Set
`API_DOCS_ENABLED=True` explicitly if docs must remain available with debug
mode disabled.

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | required | Django signing key |
| `DJANGO_DEBUG` | `True` | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated allowed hosts |
| `API_DOCS_ENABLED` | same as debug | Serve schema/Swagger/ReDoc |
| `DB_NAME` | `dentist_app` | MySQL database name |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | empty | MySQL password |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `CORS_ALLOWED_ORIGINS` | local Vite origins | Frontend origins allowed to call `/v1/` |
| `LOGIN_THROTTLE_RATE` | `10/min` | Login rate limit per IP |
| `FRONTEND_URL` | `http://localhost:5173` | Base URL used in password reset emails |
| `PASSWORD_RESET_TIMEOUT` | `3600` | Reset token lifetime in seconds |
| `PASSWORD_RESET_THROTTLE_RATE` | `5/hour` | Reset request rate limit |
| `EMAIL_BACKEND` | console backend | Use SMTP values below in production |
| `EMAIL_HOST` / `EMAIL_PORT` | empty / `587` | SMTP server |
| `EMAIL_USE_TLS` | `True` | SMTP TLS |
| `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` | empty | SMTP credentials |
| `DEFAULT_FROM_EMAIL` | `no-reply@dentist.local` | Sender address |
| `AWS_*` | empty | Optional S3 storage settings |

The password reset email links to:

```text
{FRONTEND_URL}/reset-password?uid={uid}&token={token}
```

The frontend route must match this format.

## Authentication

Obtain tokens:

```http
POST /v1/users/auth/login/
Content-Type: application/json

{"email": "admin@demo.local", "password": "DemoPass123!"}
```

Send the access token with protected requests:

```http
Authorization: Bearer <access-token>
```

Refresh and revoke tokens:

```text
POST /v1/users/auth/token/refresh/
POST /v1/users/auth/logout/
```

Other auth endpoints:

```text
GET   /v1/users/auth/me/
PATCH /v1/users/auth/me/
POST  /v1/users/auth/change-password/
POST  /v1/users/auth/password-reset/
POST  /v1/users/auth/password-reset/confirm/
```

## Clinic Onboarding

There is no public signup. Create clinics and staff through the Django admin or
the staff API:

1. Create a clinic in `/admin/`.
2. Create a user with the `clinic-admin` role for that clinic.
3. Create an active subscription for the clinic.
4. Access `POST /v1/users/staff/` to add more staff.

Patient, inventory, staff and dashboard limits are controlled by the active
subscription plan.

## API Conventions

- All endpoints are versioned under `/v1/` and require trailing slashes.
- List responses are paginated: `{"count", "next", "previous", "results"}`.
- Errors always use the same envelope:

```json
{
  "detail": "Validation failed.",
  "errors": {"email": ["This field is required."]}
}
```

`errors` is `null` for non-validation errors.

## Testing

```bash
cd backend
python manage.py check
python manage.py test -v 1
```

Validate the generated OpenAPI schema:

```bash
python manage.py spectacular --file schema.yml --validate
```

## Common Issues

- `KeyError: 'DJANGO_SECRET_KEY'`: `backend/.env` is missing or incomplete.
- MySQL connection refused: start MySQL and verify the `DB_*` values.
- Docs return 404: enable `DJANGO_DEBUG` or set `API_DOCS_ENABLED=True`.
- Password reset email not received: the default console backend prints it to
  the `runserver` terminal. Configure SMTP for real delivery.
- CORS blocked: add the frontend origin to `CORS_ALLOWED_ORIGINS`.
- PyMySQL is installed as the MySQL driver, so no native build tools are
  required on Windows.
