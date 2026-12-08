from django.db import IntegrityError, transaction
from django.utils import timezone

from items.models import Item

from .exceptions import (
    BookingConflictError,
    BookingPermissionError,
    InvalidBookingError,
    InvalidBookingTransitionError,
)
from .models import Booking


Status = Booking.Status


@transaction.atomic
def create_booking(
    *,
    item,
    borrower,
    start_date,
    end_date,
    message="",
):

    item = Item.objects.select_for_update().get(
        pk=item.pk
    )

    if item.owner_id == borrower.pk:
        raise InvalidBookingError(
            "You cannot borrow your own item."
        )

    if item.status != Item.Status.ACTIVE:
        raise InvalidBookingError(
            "This item is not accepting booking requests."
        )

    if start_date < timezone.localdate():
        raise InvalidBookingError(
            "The start date cannot be in the past."
        )

    if end_date < start_date:
        raise InvalidBookingError(
            "The end date cannot be before the start date."
        )

    if has_booking_conflict(
        item=item,
        start_date=start_date,
        end_date=end_date,
    ):
        raise BookingConflictError(
            "The item is already reserved for these dates."
        )

    return Booking.objects.create(
        item=item,
        borrower=borrower,
        start_date=start_date,
        end_date=end_date,
        message=message,
    )


def has_booking_conflict(
    *,
    item,
    start_date,
    end_date,
    exclude_booking_id=None,
):
    queryset = (
        Booking.objects
        .filter(item=item)
        .blocking()
        .overlapping(start_date, end_date)
    )

    if exclude_booking_id is not None:
        queryset = queryset.exclude(
            pk=exclude_booking_id
        )

    return queryset.exists()


def _get_locked_booking(booking):

    Item.objects.select_for_update().get(
        pk=booking.item_id
    )

    return (
        Booking.objects
        .select_for_update()
        .get(pk=booking.pk)
    )


def _require_owner(booking, user):
    if booking.item.owner_id != user.pk:
        raise BookingPermissionError(
            "Only the item owner can perform this action."
        )


def _require_participant(booking, user):
    if user.pk not in (
        booking.borrower_id,
        booking.item.owner_id,
    ):
        raise BookingPermissionError(
            "You are not a participant in this booking."
        )


def _require_status(booking, *allowed_statuses):
    if booking.status not in allowed_statuses:
        raise InvalidBookingTransitionError(
            f"This action is not permitted for a "
            f"booking with status '{booking.status}'."
        )


def _save_status(booking, new_status, **extra_fields):
    booking.status = new_status

    for field, value in extra_fields.items():
        setattr(booking, field, value)

    booking.save(
        update_fields=[
            "status",
            "updated_at",
            *extra_fields.keys(),
        ]
    )

    return booking


def approve_booking(*, booking, user):

    try:
        with transaction.atomic():
            booking = _get_locked_booking(booking)

            _require_owner(booking, user)
            _require_status(booking, Status.PENDING)

            if booking.item.status != Item.Status.ACTIVE:
                raise InvalidBookingError(
                    "The item is no longer active."
                )

            if booking.start_date < timezone.localdate():
                raise InvalidBookingError(
                    "The requested start date has passed."
                )

            if has_booking_conflict(
                item=booking.item,
                start_date=booking.start_date,
                end_date=booking.end_date,
                exclude_booking_id=booking.pk,
            ):
                raise BookingConflictError(
                    "Another reservation overlaps these dates."
                )

            return _save_status(
                booking,
                Status.APPROVED,
            )

    except IntegrityError as error:
        constraint = getattr(
            getattr(error.__cause__, "diag", None),
            "constraint_name",
            None,
        )

        if constraint == "booking_no_overlapping_reservations":
            raise BookingConflictError(
                "Another reservation overlaps these dates."
            ) from error

        raise


@transaction.atomic
def reject_booking(*, booking, user):
    booking = _get_locked_booking(booking)

    _require_owner(booking, user)
    _require_status(booking, Status.PENDING)

    return _save_status(
        booking,
        Status.REJECTED,
    )


@transaction.atomic
def cancel_booking(*, booking, user):
    booking = _get_locked_booking(booking)

    _require_participant(booking, user)

    _require_status(
        booking,
        Status.PENDING,
        Status.APPROVED,
    )

    return _save_status(
        booking,
        Status.CANCELLED,
    )


@transaction.atomic
def mark_as_borrowed(*, booking, user):
    booking = _get_locked_booking(booking)

    _require_owner(booking, user)
    _require_status(booking, Status.APPROVED)

    today = timezone.localdate()

    if not booking.start_date <= today <= booking.end_date:
        raise InvalidBookingError(
            "The item can only be handed over "
            "during the reservation period."
        )

    already_borrowed = (
        Booking.objects
        .filter(
            item_id=booking.item_id,
            status=Status.BORROWED,
        )
        .exclude(pk=booking.pk)
        .exists()
    )

    if already_borrowed:
        raise BookingConflictError(
            "The item has not been returned "
            "by the previous borrower."
        )

    return _save_status(
        booking,
        Status.BORROWED,
        borrowed_at=timezone.now(),
    )


@transaction.atomic
def complete_booking(*, booking, user):
    booking = _get_locked_booking(booking)

    _require_owner(booking, user)
    _require_status(booking, Status.BORROWED)

    return _save_status(
        booking,
        Status.COMPLETED,
        returned_at=timezone.now(),
    )
