from django.conf import settings
from django.core.validators import (
    MaxValueValidator,
    MinValueValidator,
)
from django.db import models
from django.db.models import F, Q

from items.validators import validate_image_size

from .managers import ReviewManager


class Review(models.Model):

    class Type(models.TextChoices):
        ITEM = "item", "Item review"
        BORROWER = "borrower", "Borrower review"

    booking = models.ForeignKey(
        "bookings.Booking",
        on_delete=models.PROTECT,
        related_name="reviews",
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="written_reviews",
    )

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="received_reviews",
    )

    review_type = models.CharField(
        max_length=max(map(len, Type.values)),
        choices=Type.choices,
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5),
        ],
    )

    comment = models.TextField(
        max_length=2000,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = ReviewManager()

    class Meta:
        ordering = ["-created_at", "-pk"]

        indexes = [
            models.Index(
                fields=["recipient", "review_type"],
            ),
            models.Index(
                fields=["booking", "review_type"],
            ),
        ]

        constraints = [
            models.UniqueConstraint(
                fields=["booking", "author"],
                name="unique_review_per_booking_author",
            ),
            models.UniqueConstraint(
                fields=["booking", "review_type"],
                name="unique_review_type_per_booking",
            ),
            models.CheckConstraint(
                condition=Q(
                    rating__gte=1,
                    rating__lte=5,
                ),
                name="review_valid_rating",
            ),
            models.CheckConstraint(
                condition=~Q(author=F("recipient")),
                name="review_author_not_recipient",
            ),
            models.CheckConstraint(
                condition=Q(
                    review_type__in=["item", "borrower"]
                ),
                name="review_valid_type",
            ),
        ]

    def __str__(self):
        return (
            f"{self.author} - "
            f"{self.rating}/5"
        )


class ReviewImage(models.Model):
    review = models.ForeignKey(
        Review,
        on_delete=models.CASCADE,
        related_name="images",
    )

    image = models.ImageField(
        upload_to="reviews/%Y/%m/",
        validators=[validate_image_size],
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "pk"]

    def __str__(self):
        return f"Image for review {self.review_id}"