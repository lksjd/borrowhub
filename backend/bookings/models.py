from django.conf import settings
from django.contrib.postgres.constraints import ExclusionConstraint
from django.contrib.postgres.fields import (
    DateRangeField,
    RangeOperators,
)
from django.db import models
from django.db.models import F, Q

from .managers import BookingManager


class Booking(models.Model):

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        CANCELLED = "cancelled", "Cancelled"
        BORROWED = "borrowed", "Borrowed"
        COMPLETED = "completed", "Completed"

    item = models.ForeignKey(
        "items.Item",
        on_delete=models.PROTECT,
        related_name="bookings",
    )

    borrower = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bookings",
    )

    start_date = models.DateField()
    end_date = models.DateField()

    status = models.CharField(
        max_length=max(map(len, Status.values)),
        choices=Status.choices,
        default=Status.PENDING,
    )

    message = models.TextField(
        max_length=1000,
        blank=True,
    )

    borrowed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    returned_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = BookingManager()

    class Meta:
        ordering = ["-created_at", "-pk"]

        indexes = [
            models.Index(
                fields=["borrower", "status"],
            ),
            models.Index(
                fields=["item", "status"],
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(
                    end_date__gte=F("start_date")
                ),
                name="booking_valid_date_range",
            ),
            models.CheckConstraint(
                condition=Q(
                    status__in=[
                        "pending",
                        "approved",
                        "rejected",
                        "cancelled",
                        "borrowed",
                        "completed",
                    ]
                ),
                name="booking_valid_status",
            ),
            ExclusionConstraint(
                name="booking_no_overlapping_reservations",
                expressions=[
                    ("item", RangeOperators.EQUAL),
                    (
                        models.Func(
                            F("start_date"),
                            F("end_date"),
                            models.Value("[]"),
                            function="DATERANGE",
                            output_field=DateRangeField(),
                        ),
                        RangeOperators.OVERLAPS,
                    ),
                ],
                condition=Q(
                    status__in=["approved", "borrowed"]
                ),
            ),
            models.UniqueConstraint(
                fields=["item"],
                condition=Q(status="borrowed"),
                name="booking_one_borrowed_per_item",
            ),
        ]

    def __str__(self):
        return (
            f"{self.item.title} - "
            f"{self.borrower} "
            f"({self.start_date} to {self.end_date})"
        )
