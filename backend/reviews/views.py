from django.db import transaction
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model

from django_filters.rest_framework import DjangoFilterBackend

from rest_framework import (
    filters,
    generics,
    status,
    viewsets,
)
from rest_framework.views import APIView
from rest_framework.exceptions import (
    APIException,
    PermissionDenied,
    ValidationError,
)
from rest_framework.permissions import (
    IsAuthenticated,
    IsAuthenticatedOrReadOnly,
    AllowAny,
)
from rest_framework.response import Response

from .exceptions import (
    InvalidReviewError,
    ReviewConflictError,
    ReviewPermissionError,
)
from .models import Review, ReviewImage
from .permissions import IsAuthorOrReadOnly
from .serializers import (
    ReviewCreateSerializer,
    ReviewImageSerializer,
    ReviewSerializer,
    ReviewUpdateSerializer,
)

from .services import get_user_reputation

User = get_user_model()

class ReviewConflict(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "A review already exists."
    default_code = "review_conflict"


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()

    permission_classes = [
        IsAuthenticatedOrReadOnly,
        IsAuthorOrReadOnly,
    ]

    filter_backends = [
        DjangoFilterBackend,
        filters.OrderingFilter,
    ]

    filterset_fields = (
        "recipient",
        "review_type",
        "rating",
    )

    ordering_fields = (
        "created_at",
        "rating",
    )

    ordering = ("-created_at", "-pk")

    def get_queryset(self):
        return Review.objects.with_details()

    def get_serializer_class(self):
        if self.action == "create":
            return ReviewCreateSerializer

        if self.action in (
            "update",
            "partial_update",
        ):
            return ReviewUpdateSerializer

        return ReviewSerializer

    def handle_exception(self, exc):
        if isinstance(exc, ReviewPermissionError):
            exc = PermissionDenied(str(exc))

        elif isinstance(exc, InvalidReviewError):
            exc = ValidationError(
                {"detail": str(exc)}
            )

        elif isinstance(exc, ReviewConflictError):
            exc = ReviewConflict(str(exc))

        return super().handle_exception(exc)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)
        review = serializer.save()

        response_serializer = ReviewSerializer(
            review,
            context=self.get_serializer_context(),
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        review = self.get_object()

        serializer = self.get_serializer(
            review,
            data=request.data,
            partial=partial,
        )

        serializer.is_valid(raise_exception=True)
        review = serializer.save()

        response_serializer = ReviewSerializer(
            review,
            context=self.get_serializer_context(),
        )

        return Response(response_serializer.data)


class ItemReviewListView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [
        IsAuthenticatedOrReadOnly,
    ]

    def get_queryset(self):
        return (
            Review.objects
            .item_reviews()
            .filter(
                booking__item_id=self.kwargs["item_id"]
            )
            .with_details()
        )


class ReviewImageListCreateView(
    generics.ListCreateAPIView
):
    serializer_class = ReviewImageSerializer

    permission_classes = [
        IsAuthenticatedOrReadOnly,
    ]

    pagination_class = None

    MAX_IMAGES = 3

    def get_queryset(self):
        return ReviewImage.objects.filter(
            review_id=self.kwargs["review_id"]
        )

    @transaction.atomic
    def perform_create(self, serializer):
        review = get_object_or_404(
            Review.objects.select_for_update(),
            pk=self.kwargs["review_id"],
            author=self.request.user,
        )

        if review.review_type != Review.Type.ITEM:
            raise ValidationError(
                {
                    "detail": (
                        "Only item reviews can contain images."
                    )
                }
            )

        if review.images.count() >= self.MAX_IMAGES:
            raise ValidationError(
                {"image": "A review can have up to 3 images."}
            )

        serializer.save(review=review)


class ReviewImageDeleteView(generics.DestroyAPIView):
    serializer_class = ReviewImageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ReviewImage.objects.filter(
            review_id=self.kwargs["review_id"],
            review__author=self.request.user,
        )


class UserReputationView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, user_id):
        user = get_object_or_404(
            User,
            pk=user_id,
            is_active=True,
        )

        return Response(
            get_user_reputation(user)
        )