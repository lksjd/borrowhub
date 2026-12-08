from django.urls import path

from .views import (
    FavoriteItemView,
    FavoriteListView,
)


app_name = "favorites"

urlpatterns = [
    path(
        "favorites/",
        FavoriteListView.as_view(),
        name="favorite-list",
    ),
    path(
        "favorites/<int:item_id>/",
        FavoriteItemView.as_view(),
        name="favorite-item",
    ),
]