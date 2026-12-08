from rest_framework import serializers

from items.serializers import ItemListSerializer

from .models import Favorite


class FavoriteSerializer(serializers.ModelSerializer):
    item = ItemListSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = (
            "id",
            "item",
            "created_at",
        )

        read_only_fields = fields