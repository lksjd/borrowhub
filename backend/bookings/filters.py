from django_filters import rest_framework as filters

from .models import Booking


class BookingFilter(filters.FilterSet):

    role = filters.ChoiceFilter(
        choices=[
            ("borrower", "Borrower"),
            ("owner", "Owner"),
        ],
        method="filter_role",
    )

    status = filters.ChoiceFilter(
        choices=Booking.Status.choices,
    )

    start_date = filters.DateFilter(
        field_name="start_date",
        lookup_expr="gte",
    )

    end_date = filters.DateFilter(
        field_name="end_date",
        lookup_expr="lte",
    )

    class Meta:
        model = Booking
        fields = (
            "role",
            "status",
            "start_date",
            "end_date",
        )

    def filter_role(self, queryset, name, value):
        user = self.request.user

        if value == "borrower":
            return queryset.as_borrower(user)

        if value == "owner":
            return queryset.as_owner(user)

        return queryset