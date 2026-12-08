
class BookingError(Exception):
    """Base exception for booking business rules."""


class InvalidBookingError(BookingError):
    """The booking request contains invalid information."""


class BookingConflictError(BookingError):
    """The requested dates or booking state conflict."""


class InvalidBookingTransitionError(BookingError):
    """The requested status transition is not permitted."""


class BookingPermissionError(BookingError):
    """The user cannot perform the requested operation."""
