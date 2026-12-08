from django.db import transaction

from items.models import Item

from .models import Favorite


class FavoriteError(Exception):
    """An invalid favorite operation."""


@transaction.atomic
def add_favorite(*, user, item):
    item = Item.objects.select_for_update().get(
        pk=item.pk
    )

    if item.owner_id == user.pk:
        raise FavoriteError(
            "You cannot favorite your own item."
        )

    if item.status != Item.Status.ACTIVE:
        raise FavoriteError(
            "This item is not available."
        )

    return Favorite.objects.get_or_create(
        user=user,
        item=item,
    )


def remove_favorite(*, user, item_id):
    Favorite.objects.filter(
        user=user,
        item_id=item_id,
    ).delete()
