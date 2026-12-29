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
| Platform admin | `platform@demo.local` | `DemoPass123!` |

The platform admin logs in at `POST /v1/platform/auth/login/`, not through the
normal clinic login endpoint.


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
| `FREE_TRIAL_DAYS` | `7` | Basic-plan trial length for self-service signup |
| `INVITATION_TTL_DAYS` | `7` | Staff invitation lifetime |
| `PROFILE_PICTURE_MAX_UPLOAD_MB` | `5` | Maximum user profile picture size in MB |
| `SIGNUP_THROTTLE_RATE` | `5/hour` | Signup rate limit per IP |
| `PLATFORM_LOGIN_THROTTLE_RATE` | `5/min` | Platform login rate limit per IP |
| `INVITATION_ACCEPT_THROTTLE_RATE` | `10/hour` | Invitation acceptance rate limit |
| `GOOGLE_OAUTH_CLIENT_IDS` | empty | Comma-separated Google OAuth client IDs accepted as token audiences |
| `GOOGLE_LOGIN_THROTTLE_RATE` | `10/min` | Clinic Google login rate limit |
| `GOOGLE_SIGNUP_THROTTLE_RATE` | `5/hour` | Google clinic signup rate limit |
| `PLATFORM_GOOGLE_LOGIN_THROTTLE_RATE` | `10/min` | Platform Google login rate limit |
| `EMAIL_BACKEND` | console backend | Use `django.core.mail.backends.smtp.EmailBackend` for real email |
| `EMAIL_HOST` / `EMAIL_PORT` | empty / `587` | SMTP server |
| `EMAIL_USE_TLS` | `True` | STARTTLS, usually port 587 |
| `EMAIL_USE_SSL` | `False` | Implicit SSL, usually port 465 |
| `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` | empty | SMTP credentials |
| `EMAIL_TIMEOUT` | `10` | SMTP connection timeout in seconds |
| `DEFAULT_FROM_EMAIL` | `no-reply@dentist.local` | Sender address |
| `SERVER_EMAIL` | same as default sender | Error-mail sender |
| `AWS_*` | empty | Optional S3 storage settings |

### Gmail SMTP

Gmail requires an App Password, not your normal Google password:

1. Enable 2-Step Verification on the Google account.
2. Create an App Password for Mail.
3. Configure `backend/.env`:

```dotenv
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_USE_SSL=False
EMAIL_HOST_USER=your-address@gmail.com
EMAIL_HOST_PASSWORD=your-google-app-password
DEFAULT_FROM_EMAIL=your-address@gmail.com
SERVER_EMAIL=your-address@gmail.com
```

For port `465`, use `EMAIL_USE_SSL=True` and `EMAIL_USE_TLS=False`.

Test the connection:

```bash
python manage.py send_test_email your-address@gmail.com
```

Email is used for invitations, welcome messages, password resets, and
notification emails for appointment changes, invoices, payments and low stock.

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

### Profile Pictures

Users can upload a profile picture with a multipart `PATCH` to their own
profile:

```http
PATCH /v1/users/auth/me/
Authorization: Bearer <access-token>
Content-Type: multipart/form-data

profile_picture=@avatar.jpg
```

Clinic admins can also upload or replace a staff member's picture through
`PATCH /v1/users/staff/{id}/`. JPEG, PNG and WebP images up to 5 MB are
supported. Send `profile_picture: null` to remove a picture. The `user` object
returned by login, `/v1/users/auth/me/`, staff endpoints and platform user
endpoints includes the `profile_picture` URL. In development, uploaded files
are served from `/media/`; use external media storage in production.

### Google Sign-In

Set `GOOGLE_OAUTH_CLIENT_IDS` to the Google OAuth client IDs accepted by the
backend. The frontend obtains a Google ID token and posts it:

```http
POST /v1/users/auth/google/
Content-Type: application/json

{"id_token": "<google-id-token>"}
```

The token must be valid, have a verified email, and match an existing clinic
user. The first successful sign-in links `google_sub`; later sign-ins resolve
by that subject.

New clinic owners can register with Google instead of a password:

```http
POST /v1/users/auth/google/signup/
Content-Type: application/json

{
  "id_token": "<google-id-token>",
  "clinic_name": "Bright Smiles Dental",
  "clinic_phone": "555-0100",
  "clinic_address": "1 Main St"
}
```

This creates the clinic, clinic-admin account and 7-day Basic trial. New staff
can accept a clinic invitation with a Google ID token:

```json
{"token": "<invitation-token>", "id_token": "<google-id-token>"}
```

Platform administrators use the separate platform Google endpoint:

```http
POST /v1/platform/auth/google/
```

## Clinic Onboarding

Clinics can self-register with email/password or Google and receive a 7-day
Basic trial:

```http
POST /v1/users/auth/signup/
Content-Type: application/json

{
  "email": "owner@clinic.test",
  "password": "StrongPass123!",
  "name": "Clinic Owner",
  "clinic_name": "Bright Smiles Dental",
  "clinic_phone": "555-0100",
  "clinic_address": "1 Main St"
}
```

The response contains access/refresh tokens. The clinic admin inherits the
clinic's plan entitlements; staff have no separate subscription. Plan limits
cover active staff, active patient profiles and clinical visits per calendar
month. Pending invitations count against the staff limit.

Staff invitations:

```text
GET    /v1/users/invitations/
POST   /v1/users/invitations/
GET    /v1/users/invitations/preview/?token=...
POST   /v1/users/invitations/accept/
POST   /v1/users/invitations/{id}/resend/
POST   /v1/users/invitations/{id}/revoke/
DELETE /v1/users/invitations/{id}/
```

Clinic admins may also create staff directly with `POST /v1/users/staff/`.
Both flows accept `permission_overrides`, a map of permission slug to
`allow` or `deny`, applied on top of the role template.

## Platform Administration

Platform administrators are internal users with `is_platform_admin=True`.
Create one with:

```bash
python manage.py create_platform_admin platform@example.com \
  --name "Platform Admin" \
  --password "StrongPass123!"
```

They log in only through `POST /v1/platform/auth/login/`; normal clinic login
rejects platform accounts. Once linked, they may also use
`POST /v1/platform/auth/google/`. Platform APIs live under `/v1/platform/` and
cover plans, clinics, subscriptions, users, global read-only records and the
audit log. Mutations to plans, clinics and subscriptions are audited.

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
