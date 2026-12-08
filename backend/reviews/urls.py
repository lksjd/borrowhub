from django.urls import include, path

from rest_framework.routers import SimpleRouter

from .views import (
    ItemReviewListView,
    ReviewImageDeleteView,
    ReviewImageListCreateView,
    ReviewViewSet,
    UserReputationView,
)


app_name = "reviews"

router = SimpleRouter()

router.register(
    "reviews",
    ReviewViewSet,
    basename="review",
)

urlpatterns = [
    path(
        "items/<int:item_id>/reviews/",
        ItemReviewListView.as_view(),
        name="item-reviews",
    ),
    path(
        "reviews/<int:review_id>/images/",
        ReviewImageListCreateView.as_view(),
        name="review-images",
    ),
    path(
        "reviews/<int:review_id>/images/<int:pk>/",
        ReviewImageDeleteView.as_view(),
        name="review-image-delete",
    ),
    path("", include(router.urls)),
    path(
        "users/<int:user_id>/reputation/",
        UserReputationView.as_view(),
        name="user-reputation",
    ),
]