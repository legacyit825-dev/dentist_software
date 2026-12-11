"""OpenAPI post-processing: document the uniform error envelope."""

ERROR_ENVELOPE_SCHEMA = {
    "type": "object",
    "description": (
        "Every non-2xx response uses this envelope. `errors` is a field map "
        "for validation failures and null for all other errors."
    ),
    "properties": {
        "detail": {"type": "string"},
        "errors": {
            "type": "object",
            "nullable": True,
            "additionalProperties": {},
        },
    },
    "required": ["detail", "errors"],
}

ERROR_RESPONSES = (
    ("400", "Validation failed."),
    ("401", "Authentication required."),
    ("403", "Permission denied."),
    ("404", "Resource not found."),
    ("500", "Unexpected server error."),
)


def add_error_responses(result, generator, request, public):
    """Attach the standard error response to every documented operation."""
    schemas = result.setdefault("components", {}).setdefault("schemas", {})
    schemas.setdefault("ErrorEnvelope", ERROR_ENVELOPE_SCHEMA)

    for path_item in result.get("paths", {}).values():
        if not isinstance(path_item, dict):
            continue
        for operation in path_item.values():
            if not isinstance(operation, dict) or "responses" not in operation:
                continue
            responses = operation["responses"]
            for status_code, description in ERROR_RESPONSES:
                responses.setdefault(
                    status_code,
                    {
                        "description": description,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "$ref": (
                                        "#/components/schemas/ErrorEnvelope"
                                    )
                                }
                            }
                        },
                    },
                )
    return result
