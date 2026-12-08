from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from reviews.models import Review
from reviews.services import create_review

from .mixins import ReviewTestDataMixin


class ReviewAPITests(
    ReviewTestDataMixin,
    APITestCase,
):

    def setUp(self):
        self.list_url = reverse(
            "reviews:review-list"
        )

        self.review_data = {
            "booking": self.booking.pk,
            "rating": 5,
            "comment": "Excellent item.",
        }

    def test_create_review(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.post(
            self.list_url,
            self.review_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            response.data["review_type"],
            Review.Type.ITEM,
        )

    def test_create_review_requires_authentication(self):
        response = self.client.post(
            self.list_url,
            self.review_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_invalid_rating(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        response = self.client.post(
            self.list_url,
            {
                **self.review_data,
                "rating": 6,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_duplicate_review_returns_conflict(self):
        self.client.force_authenticate(
            user=self.borrower
        )

        self.client.post(
            self.list_url,
            self.review_data,
            format="json",
        )

        response = self.client.post(
            self.list_url,
            self.review_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_409_CONFLICT,
        )

    def test_author_can_update_review(self):
        review = create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        self.client.force_authenticate(
            user=self.borrower
        )

        url = reverse(
            "reviews:review-detail",
            kwargs={"pk": review.pk},
        )

        response = self.client.patch(
            url,
            {"rating": 4},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        review.refresh_from_db()

        self.assertEqual(review.rating, 4)

    def test_other_user_cannot_update_review(self):
        review = create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        self.client.force_authenticate(
            user=self.other_user
        )

        url = reverse(
            "reviews:review-detail",
            kwargs={"pk": review.pk},
        )

        response = self.client.patch(
            url,
            {"rating": 1},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_item_reviews_are_public(self):
        create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        url = reverse(
            "reviews:item-reviews",
            kwargs={"item_id": self.item.pk},
        )

        response = self.client.get(url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

    def test_user_reputation_endpoint(self):
        create_review(
            booking=self.booking,
            author=self.borrower,
            rating=5,
        )

        url = reverse(
            "reviews:user-reputation",
            kwargs={"user_id": self.owner.pk},
        )

        response = self.client.get(url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["lending_rating"],
            5.0,
        )
