from django.urls import include, path

from rest_framework.routers import SimpleRouter

from .views import (
    BookingViewSet,
    ItemAvailabilityView,
)


app_name = "bookings"

router = SimpleRouter()

router.register(
    "bookings",
    BookingViewSet,
    basename="booking",
)

urlpatterns = [
    path(
        "items/<int:item_id>/availability/",
        ItemAvailabilityView.as_view(),
        name="item-availability",
    ),
    path("", include(router.urls)),
]