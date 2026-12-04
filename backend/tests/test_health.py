from django.test import SimpleTestCase
from django.urls import reverse


class ErrorMapTests(SimpleTestCase):
    def test_error_map_endpoint_is_public(self):
        response = self.client.get(reverse("error-map"))
        self.assertEqual(response.status_code, 200)
