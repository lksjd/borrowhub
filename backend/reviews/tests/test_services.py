from django.test import TestCase

from bookings.models import Booking
from items.models import Item

from reviews.exceptions import (
    InvalidReviewError,
    ReviewConflictError,
    ReviewPermissionError,
)
from reviews.models import Review
from reviews.services import (
    create_review,
    get_user_reputation,
)

from .mixins import ReviewTestDataMixin


class ReviewServiceTests(
    ReviewTestDataMixin,
    TestCase,
):

    def test_borrower_creates_item_review(self):
        review = create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        self.assertEqual(
            review.review_type,
            Review.Type.ITEM,
        )

        self.assertEqual(
            review.recipient,
            self.owner,
        )

    def test_owner_creates_borrower_review(self):
        review = create_review(
            booking=self.booking,
            author=self.owner,
            rating=4,
        )

        self.assertEqual(
            review.review_type,
            Review.Type.BORROWER,
        )

        self.assertEqual(
            review.recipient,
            self.borrower,
        )

    def test_incomplete_booking_cannot_be_reviewed(self):
        self.booking.status = Booking.Status.PENDING
        self.booking.save(update_fields=["status"])

        with self.assertRaises(InvalidReviewError):
            create_review(
                booking=self.booking,
                author=self.borrower,
                rating=5,
            )

    def test_unrelated_user_cannot_review(self):
        with self.assertRaises(ReviewPermissionError):
            create_review(
                booking=self.booking,
                author=self.other_user,
                rating=5,
            )

    def test_duplicate_review_is_rejected(self):
        create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        with self.assertRaises(ReviewConflictError):
            create_review(
                booking=self.booking,
                author=self.borrower,
                rating=4,
            )

    def test_item_rating_excludes_borrower_reviews(self):
        create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        create_review(
            booking=self.booking,
            author=self.owner,
            rating=1,
        )

        item = (
            Item.objects
            .with_ratings()
            .get(pk=self.item.pk)
        )

        self.assertEqual(item.average_rating, 5.0)
        self.assertEqual(item.review_count, 1)

    def test_unrated_item_has_null_average(self):
        item = (
            Item.objects
            .with_ratings()
            .get(pk=self.item.pk)
        )

        self.assertIsNone(item.average_rating)
        self.assertEqual(item.review_count, 0)

    def test_user_reputation(self):
        create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        create_review(
            booking=self.booking,
            author=self.owner,
            rating=4,
        )

        owner_reputation = get_user_reputation(
            self.owner
        )

        borrower_reputation = get_user_reputation(
            self.borrower
        )

        self.assertEqual(
            owner_reputation["lending_rating"],
            5.0,
        )

        self.assertEqual(
            borrower_reputation["borrowing_rating"],
            4.0,
        )

        self.assertEqual(
            owner_reputation["lending_review_count"],
            1,
        )