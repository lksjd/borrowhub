from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from items.models import Category, Item

from bookings.models import Booking


User = get_user_model()


class BookingAPITests(APITestCase):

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
            description="18V cordless drill.",
            city="Plovdiv",
        )

        cls.booking = Booking.objects.create(
            item=cls.item,
            borrower=cls.borrower,
            start_date=timezone.localdate(),
            end_date=(
                timezone.localdate()
                + timedelta(days=5)
            ),
        )

    def setUp(self):
        self.list_url = reverse(
            "bookings:booking-list"
        )

        self.detail_url = reverse(
            "bookings:booking-detail",
            kwargs={"pk": self.booking.pk},
        )

        self.approve_url = reverse(
            "bookings:booking-approve",
            kwargs={"pk": self.booking.pk},
        )

        self.booking_data = {
            "item": self.item.pk,
            "start_date": (
                timezone.localdate().isoformat()
            ),
            "end_date": (
                timezone.localdate()
                + timedelta(days=5)
            ).isoformat(),
        }

    def test_authentication_is_required(self):
        response = self.client.get(self.list_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_create_booking(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.post(
            self.list_url,
            self.booking_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            response.data["status"],
            Booking.Status.PENDING,
        )

    def test_owner_cannot_book_own_item(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.post(
            self.list_url,
            self.booking_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_owner_can_retrieve_booking(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_unrelated_user_cannot_retrieve_booking(self):
        self.client.force_authenticate(
            user=self.other_user
        )

        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_unrelated_user_cannot_list_booking(self):
        self.client.force_authenticate(
            user=self.other_user
        )

        response = self.client.get(self.list_url)

        self.assertEqual(response.data["count"], 0)

    def test_owner_can_approve_booking(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.post(
            self.approve_url
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["status"],
            Booking.Status.APPROVED,
        )

    def test_borrower_cannot_approve_booking(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.post(
            self.approve_url
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_direct_status_update_is_not_allowed(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.patch(
            self.detail_url,
            {"status": "approved"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def test_booking_deletion_is_not_allowed(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.delete(
            self.detail_url
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def test_filter_incoming_bookings(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.get(
            self.list_url,
            {
                "role": "owner",
                "status": "pending",
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

    def test_availability_excludes_approved_dates(self):
        self.booking.status = Booking.Status.APPROVED
        self.booking.save(update_fields=["status"])

        url = reverse(
            "bookings:item-availability",
            kwargs={"item_id": self.item.pk},
        )

        response = self.client.get(
            url,
            {
                "start_date": (
                    self.booking.start_date.isoformat()
                ),
                "end_date": (
                    self.booking.end_date.isoformat()
                ),
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertFalse(
            response.data["is_available"]
        )

        self.assertEqual(
            len(response.data["reserved_periods"]),
            1,
        )

    def test_overlapping_booking_returns_conflict(self):
        self.booking.status = Booking.Status.APPROVED
        self.booking.save(update_fields=["status"])

        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.post(
            self.list_url,
            self.booking_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_409_CONFLICT,
        )
