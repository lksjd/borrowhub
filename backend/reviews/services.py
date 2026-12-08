from django.db import IntegrityError, transaction
from django.db.models import Avg, Count, Q

from bookings.models import Booking

from .exceptions import (
    InvalidReviewError,
    ReviewConflictError,
    ReviewPermissionError,
)
from .models import Review


def create_review(
    *,
    booking,
    author,
    rating,
    comment="",
):
    try:
        with transaction.atomic():
            booking = (
                Booking.objects
                .select_for_update()
                .get(pk=booking.pk)
            )

            if author.pk == booking.borrower_id:
                recipient = booking.item.owner
                review_type = Review.Type.ITEM

            elif author.pk == booking.item.owner_id:
                recipient = booking.borrower
                review_type = Review.Type.BORROWER

            else:
                raise ReviewPermissionError(
                    "You are not a participant "
                    "in this booking."
                )

            if booking.status != Booking.Status.COMPLETED:
                raise InvalidReviewError(
                    "Only completed bookings "
                    "can be reviewed."
                )

            if author.pk == recipient.pk:
                raise InvalidReviewError(
                    "You cannot review yourself."
                )

            if not isinstance(rating, int) or not 1 <= rating <= 5:
                raise InvalidReviewError(
                    "Rating must be between 1 and 5."
                )

            if len(comment) > 2000:
                raise InvalidReviewError(
                    "Comment cannot exceed 2000 characters."
                )

            if Review.objects.filter(
                booking=booking,
                author=author,
            ).exists():
                raise ReviewConflictError(
                    "You have already reviewed "
                    "this booking."
                )

            return Review.objects.create(
                booking=booking,
                author=author,
                recipient=recipient,
                review_type=review_type,
                rating=rating,
                comment=comment,
            )

    except IntegrityError as error:
        constraint = getattr(
            getattr(error.__cause__, "diag", None),
            "constraint_name",
            None,
        )

        if constraint in {
            "unique_review_per_booking_author",
            "unique_review_type_per_booking",
        }:
            raise ReviewConflictError(
                "A review already exists for this role."
            ) from error

        raise


def get_user_reputation(user):
    return (
        Review.objects
        .received_by(user)
        .aggregate(
            lending_rating=Avg(
                "rating",
                filter=Q(
                    review_type=Review.Type.ITEM
                ),
            ),
            lending_review_count=Count(
                "id",
                filter=Q(
                    review_type=Review.Type.ITEM
                ),
            ),
            borrowing_rating=Avg(
                "rating",
                filter=Q(
                    review_type=Review.Type.BORROWER
                ),
            ),
            borrowing_review_count=Count(
                "id",
                filter=Q(
                    review_type=Review.Type.BORROWER
                ),
            ),
        )
    )