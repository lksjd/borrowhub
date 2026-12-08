from django.db import models
from django.db.models import Q


class BookingQuerySet(models.QuerySet):

    def for_user(self, user):
        return self.filter(
            Q(borrower=user) | Q(item__owner=user)
        )

    def as_borrower(self, user):
        return self.filter(borrower=user)

    def as_owner(self, user):
        return self.filter(item__owner=user)

    def blocking(self):
        return self.filter(
            status__in=[
                self.model.Status.APPROVED,
                self.model.Status.BORROWED,
            ]
        )

    def overlapping(self, start_date, end_date):
        return self.filter(
            start_date__lte=end_date,
            end_date__gte=start_date,
        )

    def with_details(self):
        return self.select_related(
            "item",
            "item__owner",
            "borrower",
        )


class BookingManager(
    models.Manager.from_queryset(BookingQuerySet)
):
    pass
