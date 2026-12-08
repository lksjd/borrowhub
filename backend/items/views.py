from django.db import transaction
from django.db.models import Q
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404
from django.utils import timezone

from django_filters.rest_framework import DjangoFilterBackend

from rest_framework import filters, generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAuthenticatedOrReadOnly,
)
from rest_framework.response import Response

from bookings.models import Booking

from .exceptions import ItemDeletionConflict
from .filters import ItemFilter, ItemOrderingFilter
from .models import Category, Item, ItemImage
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    CategorySerializer,
    ItemDetailSerializer,
    ItemImageSerializer,
    ItemListSerializer,
    ItemWriteSerializer,
    ReservedPeriodSerializer,
)

class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None


class ItemViewSet(viewsets.ModelViewSet):
    queryset = Item.objects.all()
    serializer_class = ItemListSerializer
    
    permission_classes = [
        IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    ]

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        ItemOrderingFilter,
    ]

    filterset_class = ItemFilter

    search_fields = (
        "title",
        "description",
    )

    ordering_fields = (
        "created_at",
        "title",
        "average_rating",
        "review_count",
    )

    ordering = ("-created_at",)

    def perform_destroy(self, instance):
        try:
            instance.delete()

        except ProtectedError as error:
            raise ItemDeletionConflict() from error
    
    def get_queryset(self):
        user = self.request.user

        queryset = (
            super()
            .get_queryset()
            .with_details()
            .with_ratings()
            .with_favorite_status(user)
        )

        if self.action == "my_items":
            return queryset.owned_by(user)

        if self.action == "list":
            return queryset.active()

        if user.is_authenticated:
            return queryset.filter(
                Q(status=Item.Status.ACTIVE)
                | Q(owner=user)
            )

        return queryset.active()

    def get_serializer_class(self):
        if self.action in (
            "create",
            "update",
            "partial_update",
        ):
            return ItemWriteSerializer

        if self.action == "retrieve":
            return ItemDetailSerializer
        

        return super().get_serializer_class()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(
        detail=False,
        methods=["get"],
        url_path="my-items",
        permission_classes=[IsAuthenticated],
    )
    def my_items(self, request):
        queryset = self.filter_queryset(
            self.get_queryset()
        )

        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(
                page,
                many=True,
            )

            return self.get_paginated_response(
                serializer.data
            )

        serializer = self.get_serializer(
            queryset,
            many=True,
        )

        return Response(serializer.data)
    
    @action(
        detail=True,
        methods=["get"],
        url_path="reservations",
        serializer_class=ReservedPeriodSerializer,
)
    def reservations(self, request, pk=None):
        item = self.get_object()

        queryset = (
            Booking.objects
            .filter(
                item=item,
                end_date__gte=timezone.localdate(),
            )
            .blocking()
            .order_by("start_date", "end_date")
            .values("start_date", "end_date")
        )

        serializer = self.get_serializer(
            queryset,
            many=True,
        )

        return Response(serializer.data)


class ItemImageListCreateView(generics.ListCreateAPIView):
    serializer_class = ItemImageSerializer

    permission_classes = [
        IsAuthenticatedOrReadOnly,
    ]

    pagination_class = None

    MAX_IMAGES = 5

    def get_queryset(self):
        queryset = ItemImage.objects.filter(
            item_id=self.kwargs["item_id"]
        )

        user = self.request.user

        if user.is_authenticated:
            return queryset.filter(
                Q(item__status=Item.Status.ACTIVE)
                | Q(item__owner=user)
            )

        return queryset.filter(
            item__status=Item.Status.ACTIVE
        )

    @transaction.atomic
    def perform_create(self, serializer):
        item = get_object_or_404(
            Item.objects.select_for_update(),
            pk=self.kwargs["item_id"],
            owner=self.request.user,
        )

        if item.images.count() >= self.MAX_IMAGES:
            raise ValidationError(
                {"image": "An item can have up to 5 images."}
            )

        is_primary = (
            serializer.validated_data.get(
                "is_primary",
                False,
            )
            or not item.images.exists()
        )

        if is_primary:
            item.images.filter(
                is_primary=True
            ).update(is_primary=False)

        serializer.save(
            item=item,
            is_primary=is_primary,
        )


class ItemImageDeleteView(generics.DestroyAPIView):
    serializer_class = ItemImageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ItemImage.objects.filter(
            item_id=self.kwargs["item_id"],
            item__owner=self.request.user,
        )

    @transaction.atomic
    def delete(self, request, *args, **kwargs):
        item = get_object_or_404(
            Item.objects.select_for_update(),
            pk=self.kwargs["item_id"],
            owner=request.user,
        )

        image = self.get_object()
        was_primary = image.is_primary

        image.delete()

        if was_primary:
            replacement = item.images.first()

            if replacement:
                replacement.is_primary = True
                replacement.save(
                    update_fields=["is_primary"]
                )

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )
