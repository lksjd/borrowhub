from django.db import models
from django.db.models import (
    Avg,
    BooleanField,
    Count,
    Exists,
    OuterRef,
    Q,
    Value,
)

from reviews.models import Review

class ItemQuerySet(models.QuerySet):

    def active(self):
        return self.filter(
            status=self.model.Status.ACTIVE
        )

    def owned_by(self, user):
        return self.filter(owner=user)

    def with_details(self):
        return (
            self.select_related(
                "owner",
                "category",
            )
            .prefetch_related("images")
        )

    
    def with_ratings(self):
        item_reviews = Q(
            bookings__reviews__review_type=Review.Type.ITEM
        )

        return self.annotate(
            average_rating=Avg(
                "bookings__reviews__rating",
                filter=item_reviews,
            ),
            review_count=Count(
                "bookings__reviews",
                filter=item_reviews,
                distinct=True,
            ),
        )

    def with_favorite_status(self, user):
        if not user.is_authenticated:
            return self.annotate(
                is_favorite=Value(
                    False,
                    output_field=BooleanField(),
                )
            )

        from favorites.models import Favorite

        favorites = Favorite.objects.filter(
            user=user,
            item_id=OuterRef("pk"),
        )

        return self.annotate(
            is_favorite=Exists(favorites)
        )


class ItemManager(
    models.Manager.from_queryset(ItemQuerySet)
):
    pass