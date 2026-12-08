
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .forms import (
    CustomAppUserCreationForm,
    CustomAppUserChangeForm,
)
from .models import AppUser, Profile


@admin.register(AppUser)
class UserAdmin(BaseUserAdmin):
    model = AppUser

    form = CustomAppUserChangeForm
    add_form = CustomAppUserCreationForm

    list_display = (
        "email",
        "first_name",
        "last_name",
        "is_active",
        "is_staff",
        "date_joined",
    )

    list_filter = (
        "is_active",
        "is_staff",
        "is_superuser",
    )

    search_fields = (
        "email",
        "first_name",
        "last_name",
    )

    ordering = ("-date_joined",)

    readonly_fields = (
        "id",
        "date_joined",
        "last_login",
    )

    fieldsets = (
        (
            None,
            {
                "fields": ("id", "email", "password"),
            },
        ),
        (
            "Personal information",
            {
                "fields": ("first_name", "last_name"),
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (
            "Important dates",
            {
                "fields": ("date_joined", "last_login"),
            },
        ),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "last_name",
                    "password1",
                    "password2",
                    "is_active",
                    "is_staff",
                ),
            },
        ),
    )

    filter_horizontal = ("groups", "user_permissions")


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "city",
        "country",
        "created_at",
    )

    search_fields = (
        "user__email",
        "user__first_name",
        "user__last_name",
        "city",
        "country",
    )

    list_filter = ("country",)

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    list_select_related = ("user",)
