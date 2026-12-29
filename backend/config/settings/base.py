"""Core Django configuration."""

import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]

DEBUG = os.environ.get("DJANGO_DEBUG", "True").lower() in ("1", "true", "yes")
API_DOCS_ENABLED = os.environ.get(
    "API_DOCS_ENABLED",
    "true" if DEBUG else "false",
).lower() in ("1", "true", "yes")

FRONTEND_URL = os.environ.get(
    "FRONTEND_URL",
    "http://localhost:5173",
).rstrip("/")
PASSWORD_RESET_TIMEOUT = int(
    os.environ.get("PASSWORD_RESET_TIMEOUT", 3600)
)
FREE_TRIAL_DAYS = int(os.environ.get("FREE_TRIAL_DAYS", 7))
INVITATION_TTL_DAYS = int(os.environ.get("INVITATION_TTL_DAYS", 7))
PROFILE_PICTURE_MAX_UPLOAD_MB = int(
    os.environ.get("PROFILE_PICTURE_MAX_UPLOAD_MB", 5)
)
GOOGLE_OAUTH_CLIENT_IDS = [
    client_id.strip()
    for client_id in os.environ.get("GOOGLE_OAUTH_CLIENT_IDS", "").split(",")
    if client_id.strip()
]

ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if host.strip()
]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "drf_spectacular",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "apps.clinics",
    "apps.subscriptions",
    "apps.users",
    "apps.services",
    "apps.patients",
    "apps.appointments",
    "apps.records",
    "apps.treatments",
    "apps.billing",
    "apps.inventory",
    "apps.notifications",
    "apps.dashboard",
    "apps.platform_admin",
    "apps.utils",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ.get("DB_NAME", "dentist_app"),
        "USER": os.environ.get("DB_USER", "root"),
        "PASSWORD": os.environ.get("DB_PASSWORD", ""),
        "HOST": os.environ.get("DB_HOST", "127.0.0.1"),
        "PORT": os.environ.get("DB_PORT", "3306"),
        "OPTIONS": {
            "charset": "utf8mb4",
            "init_command": "SET sql_mode='STRICT_TRANS_TABLES'",
        },
    }
}

AUTH_USER_MODEL = "users.User"

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
        "apps.utils.commons.permissions.ModulePermission",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.utils.commons.exceptions.api_exception_handler",
    "DEFAULT_THROTTLE_RATES": {
        "login": os.environ.get("LOGIN_THROTTLE_RATE", "10/min"),
        "password-reset": os.environ.get(
            "PASSWORD_RESET_THROTTLE_RATE",
            "5/hour",
        ),
        "signup": os.environ.get("SIGNUP_THROTTLE_RATE", "5/hour"),
        "platform-login": os.environ.get(
            "PLATFORM_LOGIN_THROTTLE_RATE",
            "5/min",
        ),
        "invitation-accept": os.environ.get(
            "INVITATION_ACCEPT_THROTTLE_RATE",
            "10/hour",
        ),
        "google-login": os.environ.get(
            "GOOGLE_LOGIN_THROTTLE_RATE",
            "10/min",
        ),
        "google-signup": os.environ.get(
            "GOOGLE_SIGNUP_THROTTLE_RATE",
            "5/hour",
        ),
        "platform-google-login": os.environ.get(
            "PLATFORM_GOOGLE_LOGIN_THROTTLE_RATE",
            "10/min",
        ),
    },
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Dentist App API",
    "DESCRIPTION": (
        "Multi-tenant dental clinic management API. "
        "All endpoints are versioned under /v1/ and use JWT bearer auth. "
        "Every non-2xx response returns "
        '{"detail": string, "errors": object|null}; `errors` is a field map '
        "for validation failures."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SORT_OPERATIONS": False,
    "POSTPROCESSING_HOOKS": [
        "apps.utils.commons.schema.add_error_responses",
    ],
    "TAGS": [
        {"name": "Auth", "description": "Signup, JWT login, refresh, logout, profile."},
        {"name": "Platform Auth", "description": "Separate platform administrator login."},
        {"name": "Platform", "description": "Platform administration and global records."},
        {"name": "Clinic", "description": "Clinic profile, plans and subscription."},
        {"name": "Staff", "description": "Clinic staff accounts and roles."},
        {"name": "Patients", "description": "Patients and medical history."},
        {"name": "Appointments", "description": "Appointments and live queue."},
        {"name": "Records", "description": "Visits, tooth records, prescriptions."},
        {"name": "Treatments", "description": "Treatments and follow-ups."},
        {"name": "Services", "description": "Clinic service catalog."},
        {"name": "Billing", "description": "Invoices and payments."},
        {"name": "Inventory", "description": "Stock items and movements."},
        {"name": "Notifications", "description": "Current user's inbox."},
        {"name": "Dashboard", "description": "Aggregated clinic metrics."},
        {"name": "System", "description": "Health and error metadata."},
    ],
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

CORS_URLS_REGEX = r"^/v1/.*$"
