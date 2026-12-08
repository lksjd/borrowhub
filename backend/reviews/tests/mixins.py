from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from bookings.models import Booking
from items.models import Category, Item


User = get_user_model()


class ReviewTestDataMixin:

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()

        cls.owner = User.objects.create_user(
            email="owner@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        cls.borrower = User.objects.create_user(
            email="borrower@example.com",
            password="BorrowHub2026!",
            first_name="Jane",
            last_name="Smith",
        )

        cls.other_user = User.objects.create_user(
            email="other@example.com",
            password="BorrowHub2026!",
            first_name="Other",
            last_name="User",
        )

        category = Category.objects.create(
            name="Tools",
            slug="tools",
        )

        cls.item = Item.objects.create(
            owner=cls.owner,
            category=category,
            title="Cordless Drill",
            description="18V drill.",
            city="Plovdiv",
        )

        now = timezone.now()

        cls.booking = Booking.objects.create(
            item=cls.item,
            borrower=cls.borrower,
            start_date=(
                timezone.localdate()
                - timedelta(days=5)
            ),
            end_date=timezone.localdate(),
            status=Booking.Status.COMPLETED,
            borrowed_at=now - timedelta(days=5),
            returned_at=now,
        )