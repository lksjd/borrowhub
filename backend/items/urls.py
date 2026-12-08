from django.urls import include, path

from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    ItemImageDeleteView,
    ItemImageListCreateView,
    ItemViewSet,
)


app_name = "items"

router = DefaultRouter()

router.register(
    "categories",
    CategoryViewSet,
    basename="category",
)

router.register(
    "items",
    ItemViewSet,
    basename="item",
)


urlpatterns = [
    path(
        "items/<int:item_id>/images/",
        ItemImageListCreateView.as_view(),
        name="item-images",
    ),
    path(
        "items/<int:item_id>/images/<int:pk>/",
        ItemImageDeleteView.as_view(),
        name="item-image-delete",
    ),
    path("", include(router.urls)),
]