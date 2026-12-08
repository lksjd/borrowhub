from django.db import IntegrityError, transaction
from django.test import TestCase

from reviews.models import Review

from .mixins import ReviewTestDataMixin


class ReviewModelTests(
    ReviewTestDataMixin,
    TestCase,
):

    def create_review(self, **overrides):
        data = {
            "booking": self.booking,
            "author": self.borrower,
            "recipient": self.owner,
            "review_type": Review.Type.ITEM,
            "rating": 5,
        }

        data.update(overrides)

        return Review.objects.create(**data)

    def test_valid_review(self):
        review = self.create_review()

        self.assertEqual(review.rating, 5)
        self.assertEqual(review.author, self.borrower)

    def test_invalid_rating_is_rejected(self):
        for rating in (0, 6):
            with self.subTest(rating=rating):
                with self.assertRaises(IntegrityError):
                    with transaction.atomic():
                        self.create_review(rating=rating)

    def test_duplicate_review_is_rejected(self):
        self.create_review()

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_review()

    def test_self_review_is_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.create_review(
                    recipient=self.borrower
                )

    def test_both_participants_can_review(self):
        self.create_review()

        self.create_review(
            author=self.owner,
            recipient=self.borrower,
            review_type=Review.Type.BORROWER,
        )

        self.assertEqual(
            self.booking.reviews.count(),
            2,
        )