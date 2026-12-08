from django.db.models import F
from django_filters import rest_framework as filters
from rest_framework.filters import OrderingFilter

from .models import Item


class ItemFilter(filters.FilterSet):
    category = filters.CharFilter(
        field_name="category__slug",
        lookup_expr="iexact",
    )

    city = filters.CharFilter(
        field_name="city",
        lookup_expr="iexact",
    )

    condition = filters.ChoiceFilter(
        choices=Item.Condition.choices,
    )

    status = filters.ChoiceFilter(
        choices=Item.Status.choices,
    )

    class Meta:
        model = Item
        fields = (
            "category",
            "city",
            "condition",
            "status",
        )

class ItemOrderingFilter(OrderingFilter):
    
    def filter_queryset(self, request, queryset, view):
        ordering = self.get_ordering(
            request, queryset, view
        )

        if not ordering:
            return queryset

        expressions = []

        for field in ordering:
            if field == "-average_rating":
                expressions.append(
                    F("average_rating").desc(nulls_last=True)
                )

            elif field == "average_rating":
                expressions.append(
                    F("average_rating").asc(nulls_last=True)
                )

            else:
                expressions.append(field)

        return queryset.order_by(*expressions)