from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase


User = get_user_model()


class AuthenticationTests(APITestCase):

    def setUp(self):
        self.register_url = reverse("accounts:register")
        self.login_url = reverse("accounts:login")
        self.current_user_url = reverse("accounts:current-user")

        self.user_data = {
            "email": "john@example.com",
            "first_name": "John",
            "last_name": "Smith",
            "password": "BorrowHub2026!",
            "password_confirm": "BorrowHub2026!",
        }

    def create_test_user(self):
        return User.objects.create_user(
            email=self.user_data["email"],
            password=self.user_data["password"],
            first_name=self.user_data["first_name"],
            last_name=self.user_data["last_name"],
        )

    def test_registration(self):
        response = self.client.post(
            self.register_url,
            self.user_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        user = User.objects.get(
            email=self.user_data["email"]
        )

        self.assertEqual(user.first_name, "John")
        self.assertEqual(user.last_name, "Smith")

        self.assertTrue(
            user.check_password(self.user_data["password"])
        )

        self.assertNotIn("password", response.data)
        self.assertNotIn("password_confirm", response.data)

    def test_registration_with_password_mismatch(self):
        self.user_data["password_confirm"] = "DifferentPassword"

        response = self.client.post(
            self.register_url,
            self.user_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertFalse(
            User.objects.filter(
                email=self.user_data["email"]
            ).exists()
        )

    def test_registration_with_duplicate_email(self):
        self.create_test_user()

        self.user_data["email"] = "JOHN@EXAMPLE.COM"

        response = self.client.post(
            self.register_url,
            self.user_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(
            User.objects.filter(
                email__iexact=self.user_data["email"]
            ).count(),
            1,
        )

    def test_login_and_jwt_authentication(self):
        user = self.create_test_user()

        login_response = self.client.post(
            self.login_url,
            {
                "email": "JOHN@EXAMPLE.COM",
                "password": self.user_data["password"],
            },
            format="json",
        )

        self.assertEqual(
            login_response.status_code,
            status.HTTP_200_OK,
        )

        self.assertIn("access", login_response.data)
        self.assertIn("refresh", login_response.data)

        access_token = login_response.data["access"]

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {access_token}"
        )

        response = self.client.get(self.current_user_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["email"], user.email)
        self.assertNotIn("password", response.data)

    def test_login_with_invalid_password(self):
        self.create_test_user()

        response = self.client.post(
            self.login_url,
            {
                "email": self.user_data["email"],
                "password": "IncorrectPassword",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    def test_login_with_inactive_user(self):
        user = self.create_test_user()

        user.is_active = False
        user.save(update_fields=["is_active"])

        response = self.client.post(
            self.login_url,
            {
                "email": self.user_data["email"],
                "password": self.user_data["password"],
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    def test_unauthenticated_current_user_access(self):
        response = self.client.get(self.current_user_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_invalid_jwt_token(self):
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer invalid-token"
        )

        response = self.client.get(self.current_user_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    
    def test_logout_blacklists_refresh_token(self):
        user = self.create_test_user()

        login_response = self.client.post(
            self.login_url,
            {
                "email": user.email,
                "password": self.user_data["password"],
            },
            format="json",
        )

        self.assertEqual(
            login_response.status_code,
            status.HTTP_200_OK,
        )

        access = login_response.data["access"]
        refresh = login_response.data["refresh"]

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {access}"
        )

        logout_response = self.client.post(
            "/api/v1/auth/logout/",
            {"refresh": refresh},
            format="json",
        )

        self.assertIn(
            logout_response.status_code,
            [
                status.HTTP_200_OK,
                status.HTTP_204_NO_CONTENT,
            ],
        )

        self.client.credentials()

        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )

        self.assertEqual(
            refresh_response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    
    def test_rotated_refresh_token_cannot_be_reused(self):
        user = self.create_test_user()

        login_response = self.client.post(
            self.login_url,
            {
                "email": user.email,
                "password": self.user_data["password"],
            },
            format="json",
        )

        self.assertEqual(
            login_response.status_code,
            status.HTTP_200_OK,
        )

        old_refresh = login_response.data["refresh"]

        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": old_refresh},
            format="json",
        )

        self.assertEqual(
            refresh_response.status_code,
            status.HTTP_200_OK,
        )

        self.assertIn("access", refresh_response.data)
        self.assertIn("refresh", refresh_response.data)

        new_refresh = refresh_response.data["refresh"]

        self.assertNotEqual(old_refresh, new_refresh)

        reuse_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": old_refresh},
            format="json",
        )

        self.assertEqual(
            reuse_response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    
    def test_logout_without_access_token(self):
        user = self.create_test_user()

        login_response = self.client.post(
            self.login_url,
            {
                "email": user.email,
                "password": self.user_data["password"],
            },
            format="json",
        )

        self.assertEqual(
            login_response.status_code,
            status.HTTP_200_OK,
        )

        refresh = login_response.data["refresh"]

        self.client.credentials()

        logout_response = self.client.post(
            "/api/v1/auth/logout/",
            {"refresh": refresh},
            format="json",
        )

        self.assertIn(
            logout_response.status_code,
            [
                status.HTTP_200_OK,
                status.HTTP_204_NO_CONTENT,
            ],
        )

        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )

        self.assertEqual(
            refresh_response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    
    def test_logout_with_invalid_refresh_token(self):
        response = self.client.post(
        "/api/v1/auth/logout/",
        {"refresh": "invalid-token"},
        format="json",
    )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )


def test_logout_without_refresh_token(self):
    response = self.client.post(
        "/api/v1/auth/logout/",
        {},
        format="json",
    )

    self.assertEqual(
        response.status_code,
        status.HTTP_400_BAD_REQUEST,
    )


def test_logout_with_access_token_instead_of_refresh(self):
    user = self.create_test_user()

    login_response = self.client.post(
        self.login_url,
        {
            "email": user.email,
            "password": self.user_data["password"],
        },
        format="json",
    )

    self.assertEqual(
        login_response.status_code,
        status.HTTP_200_OK,
    )

    response = self.client.post(
        "/api/v1/auth/logout/",
        {"refresh": login_response.data["access"]},
        format="json",
    )

    self.assertEqual(
        response.status_code,
        status.HTTP_400_BAD_REQUEST,
    )