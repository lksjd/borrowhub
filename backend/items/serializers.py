from django.contrib.auth import get_user_model

from rest_framework import serializers

from .models import Category, Item, ItemImage


User = get_user_model()


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "slug",
            "description",
        )


class ItemOwnerSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(
        source="get_full_name",
        read_only=True,
    )

    class Meta:
        model = User
        fields = (
            "id",
            "first_name",
            "last_name",
            "full_name",
        )


class ItemImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemImage
        fields = (
            "id",
            "image",
            "is_primary",
            "created_at",
        )

        read_only_fields = (
            "id",
            "created_at",
        )


class ItemListSerializer(serializers.ModelSerializer):
    owner = ItemOwnerSerializer(read_only=True)
    category = CategorySerializer(read_only=True)

    primary_image = serializers.SerializerMethodField()
    
    average_rating = serializers.FloatField(
        read_only=True,
        allow_null=True,
)

    review_count = serializers.IntegerField(
        read_only=True,
    )

    is_favorite = serializers.BooleanField(
        read_only=True,
    )

    class Meta:
        model = Item
        fields = (
            "id",
            "owner",
            "category",
            "title",
            "condition",
            "status",
            "city",
            "primary_image",
            "average_rating",
            "review_count",
            "is_favorite",
            "created_at",
        )

    def get_primary_image(self, obj):
        images = list(obj.images.all())

        if not images:
            return None

        image = next(
            (image for image in images if image.is_primary),
            images[0],
        )

        request = self.context.get("request")

        if request:
            return request.build_absolute_uri(image.image.url)

        return image.image.url


class ItemDetailSerializer(ItemListSerializer):
    images = ItemImageSerializer(
        many=True,
        read_only=True,
    )

    class Meta(ItemListSerializer.Meta):
        fields = ItemListSerializer.Meta.fields + (
            "description",
            "images",
            "updated_at",
        )


class ItemWriteSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Item
        fields = (
            "id",
            "category",
            "title",
            "description",
            "condition",
            "status",
            "city",
        )

        read_only_fields = ("id",)


class ReservedPeriodSerializer(serializers.Serializer):
    start_date = serializers.DateField()
    end_date = serializers.DateField()