from django.shortcuts import get_object_or_404
from django.utils import timezone

from django_filters.rest_framework import DjangoFilterBackend

from rest_framework import (
    generics,
    mixins,
    status,
    viewsets,
)
from rest_framework.decorators import action
from rest_framework.exceptions import (
    APIException,
    PermissionDenied,
    ValidationError,
)
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
)
from rest_framework.response import Response

from items.models import Item

from .exceptions import (
    BookingConflictError,
    BookingPermissionError,
    InvalidBookingError,
    InvalidBookingTransitionError,
)
from .filters import BookingFilter
from .models import Booking
from .serializers import (
    AvailabilityQuerySerializer,
    BookingCreateSerializer,
    BookingSerializer,
    ReservedPeriodSerializer,
)
from .services import (
    approve_booking,
    cancel_booking,
    complete_booking,
    mark_as_borrowed,
    reject_booking,
)


class Conflict(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "The booking operation conflicts."
    default_code = "booking_conflict"


class BookingViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Booking.objects.all()

    permission_classes = [IsAuthenticated]

    filter_backends = [DjangoFilterBackend]
    filterset_class = BookingFilter

    def get_queryset(self):
        user = self.request.user

        if not user.is_authenticated:
            return Booking.objects.none()

        return (
            Booking.objects
            .for_user(user)
            .with_details()
        )

    def get_serializer_class(self):
        if self.action == "create":
            return BookingCreateSerializer

        return BookingSerializer

    def handle_exception(self, exc):
        if isinstance(exc, BookingPermissionError):
            exc = PermissionDenied(str(exc))

        elif isinstance(exc, InvalidBookingError):
            exc = ValidationError(
                {"detail": str(exc)}
            )

        elif isinstance(
            exc,
            (
                BookingConflictError,
                InvalidBookingTransitionError,
            ),
        ):
            exc = Conflict(str(exc))

        return super().handle_exception(exc)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        booking = serializer.save()

        response_serializer = BookingSerializer(
            booking,
            context=self.get_serializer_context(),
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED,
        )

    def _perform_transition(self, service):
        booking = self.get_object()

        booking = service(
            booking=booking,
            user=self.request.user,
        )

        serializer = self.get_serializer(booking)

        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._perform_transition(
            approve_booking
        )

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._perform_transition(
            reject_booking
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        return self._perform_transition(
            cancel_booking
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="borrow",
    )
    def borrow(self, request, pk=None):
        return self._perform_transition(
            mark_as_borrowed
        )

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        return self._perform_transition(
            complete_booking
        )


class ItemAvailabilityView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    serializer_class = AvailabilityQuerySerializer

    def get(self, request, item_id):
        item = get_object_or_404(
            Item,
            pk=item_id,
            status=Item.Status.ACTIVE,
        )

        serializer = self.get_serializer(
            data=request.query_params
        )

        serializer.is_valid(raise_exception=True)

        start_date = serializer.validated_data[
            "start_date"
        ]

        end_date = serializer.validated_data[
            "end_date"
        ]

        reserved_periods = (
            Booking.objects
            .filter(item=item)
            .blocking()
            .overlapping(start_date, end_date)
            .order_by("start_date")
        )

        periods = ReservedPeriodSerializer(
            reserved_periods,
            many=True,
        ).data

        currently_borrowed = Booking.objects.filter(
            item=item,
            status=Booking.Status.BORROWED,
        ).exists()

        return Response(
            {
                "item": item.pk,
                "start_date": start_date,
                "end_date": end_date,
                "is_available": (
                    not periods
                    and start_date >= timezone.localdate()
                ),
                "currently_borrowed": currently_borrowed,
                "reserved_periods": periods,
            }
        )