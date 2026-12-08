from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase
from django.utils import timezone

from items.models import Category, Item

from bookings.models import Booking


User = get_user_model()


class BookingModelTests(TestCase):

    @classmethod
    def setUpTestData(cls):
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

        category = Category.objects.create(
            name="Tools",
            slug="tools",
        )

        cls.item = Item.objects.create(
            owner=cls.owner,
            category=category,
            title="Cordless Drill",
            description="18V cordless drill.",
            city="Plovdiv",
        )

        cls.start_date = (
            timezone.localdate() + timedelta(days=2)
        )

        cls.end_date = (
            cls.start_date + timedelta(days=5)
        )

    def create_booking(self, **overrides):
        data = {
            "item": self.item,
            "borrower": self.borrower,
            "start_date": self.start_date,
            "end_date": self.end_date,
        }

        data.update(overrides)

        return Booking.objects.create(**data)

    def test_default_status_is_pending(self):
        booking = self.create_booking()

        self.assertEqual(
            booking.status,
            Booking.Status.PENDING,
        )

    def test_invalid_date_range_is_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_booking(
                    end_date=(
                        self.start_date
                        - timedelta(days=1)
                    )
                )

    def test_overlapping_pending_bookings_are_allowed(self):
        self.create_booking()
        self.create_booking()

        self.assertEqual(
            Booking.objects.count(),
            2,
        )

    def test_overlapping_approved_bookings_are_rejected(self):
        self.create_booking(
            status=Booking.Status.APPROVED
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_booking(
                    status=Booking.Status.APPROVED
                )

    def test_adjacent_bookings_are_allowed(self):
        self.create_booking(
            status=Booking.Status.APPROVED
        )

        next_start = (
            self.end_date + timedelta(days=1)
        )

        self.create_booking(
            status=Booking.Status.APPROVED,
            start_date=next_start,
            end_date=next_start + timedelta(days=3),
        )

        self.assertEqual(
            Booking.objects.count(),
            2,
        )

    def test_same_boundary_date_is_overlapping(self):
        self.create_booking(
            status=Booking.Status.APPROVED
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_booking(
                    status=Booking.Status.APPROVED,
                    start_date=self.end_date,
                    end_date=self.end_date + timedelta(days=3),
                )

    def test_item_with_booking_cannot_be_deleted(self):
        self.create_booking()

        with self.assertRaises(ProtectedError):
            self.item.delete()

    def test_only_one_borrowed_booking_per_item(self):
        self.create_booking(
            status=Booking.Status.BORROWED
        )

        next_start = self.end_date + timedelta(days=1)

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_booking(
                    status=Booking.Status.BORROWED,
                    start_date=next_start,
                    end_date=next_start + timedelta(days=3),
                )