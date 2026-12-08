from rest_framework import serializers

from bookings.models import Booking
from items.serializers import ItemOwnerSerializer

from .models import Review, ReviewImage
from .services import create_review


class ReviewImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ReviewImage
        fields = (
            "id",
            "image",
            "created_at",
        )

        read_only_fields = (
            "id",
            "created_at",
        )


class ReviewSerializer(serializers.ModelSerializer):
    author = ItemOwnerSerializer(read_only=True)
    recipient = ItemOwnerSerializer(read_only=True)

    item_id = serializers.ReadOnlyField(
        source="booking.item_id"
    )

    item_title = serializers.CharField(
        source="booking.item.title",
        read_only=True,
    )

    images = ReviewImageSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = Review
        fields = (
            "id",
            "author",
            "recipient",
            "review_type",
            "item_id",
            "item_title",
            "rating",
            "comment",
            "images",
            "created_at",
            "updated_at",
        )

        read_only_fields = fields


class ReviewCreateSerializer(serializers.ModelSerializer):
    booking = serializers.PrimaryKeyRelatedField(
        queryset=Booking.objects.none()
    )

    class Meta:
        model = Review
        fields = (
            "booking",
            "rating",
            "comment",
        )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["booking"].queryset = (
                Booking.objects.for_user(request.user)
            )

    def create(self, validated_data):
        return create_review(
            author=self.context["request"].user,
            **validated_data,
        )


class ReviewUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Review
        fields = (
            "rating",
            "comment",
        )