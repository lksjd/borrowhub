from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase


User = get_user_model()


class UserManagerTests(TestCase):

    def test_create_user(self):
        user = User.objects.create_user(
            email="John@EXAMPLE.COM",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        user.refresh_from_db()

        self.assertEqual(user.email, "john@example.com")
        self.assertTrue(user.check_password("BorrowHub2026!"))
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_create_user_without_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(
                email="",
                password="BorrowHub2026!",
                first_name="John",
                last_name="Smith",
            )

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            email="admin@example.com",
            password="AdminPassword2026!",
            first_name="Admin",
            last_name="User",
        )

        user.refresh_from_db()

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)

    def test_create_superuser_with_is_staff_false(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="admin@example.com",
                password="AdminPassword2026!",
                first_name="Admin",
                last_name="User",
                is_staff=False,
            )

    def test_create_superuser_with_is_superuser_false(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="admin@example.com",
                password="AdminPassword2026!",
                first_name="Admin",
                last_name="User",
                is_superuser=False,
            )

    def test_create_user_with_duplicate_email(self):
        User.objects.create_user(
            email="john@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.create_user(
                    email="JOHN@example.com",
                    password="BorrowHub2026!",
                    first_name="Another",
                    last_name="User",
                )