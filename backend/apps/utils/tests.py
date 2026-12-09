"""Tests for cross-cutting middleware behaviour."""

from django.test import TestCase


class CorsHeaderTests(TestCase):
    def test_allowed_origin_is_permitted(self):
        response = self.client.options(
            "/v1/users/auth/login/",
            HTTP_ORIGIN="http://localhost:5173",
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
        )
        self.assertEqual(
            response["Access-Control-Allow-Origin"],
            "http://localhost:5173",
        )

    def test_disallowed_origin_gets_no_header(self):
        response = self.client.get(
            "/v1/users/auth/me/",
            HTTP_ORIGIN="http://evil.test",
        )
        self.assertNotIn("Access-Control-Allow-Origin", response)
