from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from items.models import Category, Item

from bookings.exceptions import (
    BookingConflictError,
    BookingPermissionError,
    InvalidBookingError,
    InvalidBookingTransitionError,
)
from bookings.models import Booking
from bookings.services import (
    approve_booking,
    cancel_booking,
    complete_booking,
    create_booking,
    mark_as_borrowed,
    reject_booking,
)


User = get_user_model()


class BookingServiceTests(TestCase):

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

    def setUp(self):
        self.today = timezone.localdate()

        self.booking_data = {
            "item": self.item,
            "borrower": self.borrower,
            "start_date": self.today,
            "end_date": self.today + timedelta(days=5),
        }

    def create_pending_booking(self, **overrides):
        data = self.booking_data.copy()
        data.update(overrides)

        return create_booking(**data)

    def test_create_booking(self):
        booking = self.create_pending_booking()

        self.assertEqual(
            booking.status,
            Booking.Status.PENDING,
        )

        self.assertEqual(
            booking.borrower,
            self.borrower,
        )

    def test_cannot_borrow_own_item(self):
        with self.assertRaises(InvalidBookingError):
            self.create_pending_booking(
                borrower=self.owner
            )

    def test_cannot_book_inactive_item(self):
        self.item.status = Item.Status.INACTIVE
        self.item.save(update_fields=["status"])

        with self.assertRaises(InvalidBookingError):
            self.create_pending_booking()

    def test_start_date_cannot_be_in_past(self):
        with self.assertRaises(InvalidBookingError):
            self.create_pending_booking(
                start_date=(
                    self.today - timedelta(days=1)
                )
            )

    def test_owner_can_approve_booking(self):
        booking = self.create_pending_booking()

        approve_booking(
            booking=booking,
            user=self.owner,
        )

        booking.refresh_from_db()

        self.assertEqual(
            booking.status,
            Booking.Status.APPROVED,
        )

    def test_borrower_cannot_approve_booking(self):
        booking = self.create_pending_booking()

        with self.assertRaises(BookingPermissionError):
            approve_booking(
                booking=booking,
                user=self.borrower,
            )

    def test_overlapping_requests_cannot_both_be_approved(self):
        first = self.create_pending_booking()
        second = self.create_pending_booking()

        approve_booking(
            booking=first,
            user=self.owner,
        )

        with self.assertRaises(BookingConflictError):
            approve_booking(
                booking=second,
                user=self.owner,
            )

        second.refresh_from_db()

        self.assertEqual(
            second.status,
            Booking.Status.PENDING,
        )

    def test_owner_can_reject_booking(self):
        booking = self.create_pending_booking()

        reject_booking(
            booking=booking,
            user=self.owner,
        )

        booking.refresh_from_db()

        self.assertEqual(
            booking.status,
            Booking.Status.REJECTED,
        )

    def test_borrower_can_cancel_booking(self):
        booking = self.create_pending_booking()

        cancel_booking(
            booking=booking,
            user=self.borrower,
        )

        booking.refresh_from_db()

        self.assertEqual(
            booking.status,
            Booking.Status.CANCELLED,
        )

    def test_cancelled_booking_cannot_be_approved(self):
        booking = self.create_pending_booking()

        cancel_booking(
            booking=booking,
            user=self.borrower,
        )

        with self.assertRaises(
            InvalidBookingTransitionError
        ):
            approve_booking(
                booking=booking,
                user=self.owner,
            )

    def test_pending_booking_cannot_be_borrowed(self):
        booking = self.create_pending_booking()

        with self.assertRaises(
            InvalidBookingTransitionError
        ):
            mark_as_borrowed(
                booking=booking,
                user=self.owner,
            )

    def test_complete_booking_lifecycle(self):
        booking = self.create_pending_booking()

        approve_booking(
            booking=booking,
            user=self.owner,
        )

        mark_as_borrowed(
            booking=booking,
            user=self.owner,
        )

        booking.refresh_from_db()

        self.assertEqual(
            booking.status,
            Booking.Status.BORROWED,
        )

        self.assertIsNotNone(booking.borrowed_at)

        complete_booking(
            booking=booking,
            user=self.owner,
        )

        booking.refresh_from_db()

        self.assertEqual(
            booking.status,
            Booking.Status.COMPLETED,
        )

        self.assertIsNotNone(booking.returned_at)

    def test_cancelled_booking_releases_availability(self):
        booking = self.create_pending_booking()

        approve_booking(
            booking=booking,
            user=self.owner,
        )

        cancel_booking(
            booking=booking,
            user=self.borrower,
        )

        new_booking = self.create_pending_booking()

        approve_booking(
            booking=new_booking,
            user=self.owner,
        )

        new_booking.refresh_from_db()

        self.assertEqual(
            new_booking.status,
            Booking.Status.APPROVED,
        )
