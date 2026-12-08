from django.contrib import admin

from .models import Review, ReviewImage


class ReviewImageInline(admin.TabularInline):
    model = ReviewImage
    extra = 0

    readonly_fields = (
        "image",
        "created_at",
    )

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "author",
        "recipient",
        "review_type",
        "rating",
        "created_at",
    )

    list_filter = (
        "review_type",
        "rating",
        "created_at",
    )

    search_fields = (
        "author__email",
        "recipient__email",
        "booking__item__title",
        "comment",
    )

    list_select_related = (
        "author",
        "recipient",
        "booking",
    )

    readonly_fields = (
        "booking",
        "author",
        "recipient",
        "review_type",
        "rating",
        "comment",
        "created_at",
        "updated_at",
    )

    inlines = [ReviewImageInline]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False