from rest_framework import serializers

from items.models import Item
from items.serializers import ItemOwnerSerializer

from .models import Booking
from .services import create_booking


class BookingItemSerializer(serializers.ModelSerializer):
    owner = ItemOwnerSerializer(read_only=True)

    class Meta:
        model = Item
        fields = (
            "id",
            "title",
            "city",
            "owner",
        )


class BookingSerializer(serializers.ModelSerializer):
    item = BookingItemSerializer(read_only=True)
    borrower = ItemOwnerSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = (
            "id",
            "item",
            "borrower",
            "start_date",
            "end_date",
            "status",
            "message",
            "borrowed_at",
            "returned_at",
            "created_at",
            "updated_at",
        )

        read_only_fields = fields


class BookingCreateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Booking
        fields = (
            "item",
            "start_date",
            "end_date",
            "message",
        )

    def create(self, validated_data):
        return create_booking(
            borrower=self.context["request"].user,
            **validated_data,
        )


class AvailabilityQuerySerializer(serializers.Serializer):
    start_date = serializers.DateField()
    end_date = serializers.DateField()

    def validate(self, attrs):
        if attrs["end_date"] < attrs["start_date"]:
            raise serializers.ValidationError(
                {
                    "end_date": (
                        "The end date cannot be before "
                        "the start date."
                    )
                }
            )

        return attrs


class ReservedPeriodSerializer(serializers.ModelSerializer):

    class Meta:
        model = Booking
        fields = (
            "start_date",
            "end_date",
        )
