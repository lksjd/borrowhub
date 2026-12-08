from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase

from accounts.models import Profile


User = get_user_model()


class UserModelTests(TestCase):

    def test_email_must_be_unique(self):
        User.objects.create_user(
            email="john@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.create_user(
                    email="JOHN@EXAMPLE.COM",
                    password="AnotherPassword2026!",
                    first_name="Another",
                    last_name="User",
                )

    def test_email_must_be_case_insensitively_unique(self):
        User.objects.create_user(
        email="john@example.com",
        password="BorrowHub2026!",
        first_name="John",
        last_name="Smith",
    )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.bulk_create([
                    User(
                        email="JOHN@EXAMPLE.COM",
                        first_name="Another",
                        last_name="User",
                    )
                ])
    
class ProfileModelTests(TestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            email="john@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

    def test_profile_created_automatically(self):
        self.assertTrue(
            Profile.objects.filter(user=self.user).exists()
        )
