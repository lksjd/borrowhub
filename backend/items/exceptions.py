from rest_framework import status
from rest_framework.exceptions import APIException

class ItemDeletionConflict(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = (
        "This item has booking history and cannot "
        "be deleted. Archive it instead."
    )
    default_code = "item_deletion_conflict"