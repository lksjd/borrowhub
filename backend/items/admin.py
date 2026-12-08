from django.contrib import admin

from .models import Category, Item, ItemImage


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "slug",
    )

    search_fields = ("name",)

    prepopulated_fields = {
        "slug": ("name",),
    }


class ItemImageInline(admin.TabularInline):
    model = ItemImage
    extra = 0
    max_num = 5

    readonly_fields = (
        "created_at",
    )


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "owner",
        "category",
        "condition",
        "status",
        "city",
        "created_at",
    )

    list_filter = (
        "category",
        "condition",
        "status",
        "city",
    )

    search_fields = (
        "title",
        "description",
        "owner__email",
    )

    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )

    list_select_related = (
        "owner",
        "category",
    )

    autocomplete_fields = (
        "owner",
        "category",
    )

    inlines = [ItemImageInline]

    ordering = ("-created_at",)
