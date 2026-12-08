from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase


User = get_user_model()


class ProfileTests(APITestCase):

    def setUp(self):
        self.profile_url = reverse("accounts:profile")

        self.user = User.objects.create_user(
            email="john@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

    def test_unauthenticated_profile_access(self):
        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_unauthenticated_profile_update(self):
        response = self.client.patch(
            self.profile_url,
            {"city": "Plovdiv"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_profile_access_returns_own_profile(self):
        another_user = User.objects.create_user(
            email="another@example.com",
            password="AnotherPassword2026!",
            first_name="Another",
            last_name="User",
        )

        self.user.profile.city = "Plovdiv"
        self.user.profile.save(update_fields=["city"])

        another_user.profile.city = "Sofia"
        another_user.profile.save(update_fields=["city"])

        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["city"], "Plovdiv")

    def test_profile_update_does_not_affect_other_users(self):
        another_user = User.objects.create_user(
            email="another@example.com",
            password="AnotherPassword2026!",
            first_name="Another",
            last_name="User",
        )

        another_user.profile.city = "Sofia"
        another_user.profile.save(update_fields=["city"])

        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.profile_url,
            {"city": "Plovdiv"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.user.profile.refresh_from_db()
        another_user.profile.refresh_from_db()

        self.assertEqual(self.user.profile.city, "Plovdiv")
        self.assertEqual(another_user.profile.city, "Sofia")