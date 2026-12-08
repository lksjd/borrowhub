from django.db import models


class ReviewQuerySet(models.QuerySet):

    def for_item(self, item):
        return self.filter(
            booking__item=item,
            review_type=self.model.Type.ITEM,
        )

    def written_by(self, user):
        return self.filter(author=user)

    def received_by(self, user):
        return self.filter(recipient=user)

    def item_reviews(self):
        return self.filter(
            review_type=self.model.Type.ITEM
        )

    def borrower_reviews(self):
        return self.filter(
            review_type=self.model.Type.BORROWER
        )

    def with_details(self):
        return (
            self.select_related(
                "author",
                "recipient",
                "booking",
                "booking__item",
            )
            .prefetch_related("images")
        )


class ReviewManager(
    models.Manager.from_queryset(ReviewQuerySet)
):
    pass