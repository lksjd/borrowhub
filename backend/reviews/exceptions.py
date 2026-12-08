class ReviewError(Exception):
    """Base exception for review operations."""


class InvalidReviewError(ReviewError):
    """The review violates a business rule."""


class ReviewConflictError(ReviewError):
    """A conflicting review already exists."""


class ReviewPermissionError(ReviewError):
    """The user cannot perform the review operation."""