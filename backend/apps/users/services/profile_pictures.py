"""Validation helpers for user profile pictures."""

import os

from django.conf import settings

from apps.users.models.users import ALLOWED_PROFILE_PICTURE_EXTENSIONS

IMAGE_SIGNATURE_BYTES = 12


def detect_image_content_type(upload):
    upload.seek(0)
    head = upload.read(IMAGE_SIGNATURE_BYTES)
    upload.seek(0)

    if head.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(head) >= 12 and head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    return None


def validate_profile_picture(upload):
    if upload is None:
        raise ValueError("A profile picture is required.")

    if not getattr(upload, "size", 0):
        raise ValueError("The uploaded profile picture is empty.")

    max_mb = int(getattr(settings, "PROFILE_PICTURE_MAX_UPLOAD_MB", 5))
    max_bytes = max_mb * 1024 * 1024
    if upload.size > max_bytes:
        raise ValueError(f"Profile picture cannot exceed {max_mb} MB.")

    filename = getattr(upload, "name", "") or ""
    ext = os.path.splitext(filename)[1].lower()
    expected_type = ALLOWED_PROFILE_PICTURE_EXTENSIONS.get(ext)
    if expected_type is None:
        raise ValueError("Only JPEG, PNG, and WebP images are allowed.")

    detected_type = detect_image_content_type(upload)
    if detected_type is None:
        raise ValueError(
            "The uploaded file is not a valid JPEG, PNG, or WebP image."
        )
    if detected_type != expected_type:
        raise ValueError("The file extension does not match the image content.")
    return detected_type


def delete_profile_picture(file):
    if file and getattr(file, "name", ""):
        file.storage.delete(file.name)
