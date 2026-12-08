from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "item",
        "borrower",
        "start_date",
        "end_date",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "start_date",
        "end_date",
    )

    search_fields = (
        "item__title",
        "borrower__email",
        "item__owner__email",
    )

    list_select_related = (
        "item",
        "borrower",
    )

    readonly_fields = (
        "id",
        "item",
        "borrower",
        "start_date",
        "end_date",
        "status",
        "message",
        "borrowed_at",
        "returned_at",
        "created_at",
        "updated_at",
    )

    date_hierarchy = "created_at"

    ordering = ("-created_at",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False