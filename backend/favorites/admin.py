from django.contrib import admin

from .models import Favorite


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "item",
        "created_at",
    )

    search_fields = (
        "user__email",
        "item__title",
    )

    list_select_related = (
        "user",
        "item",
    )

    readonly_fields = (
        "user",
        "item",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False