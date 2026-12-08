
from django.contrib.auth.forms import (
    BaseUserCreationForm,
    UserChangeForm,
)

from .models import AppUser


class CustomAppUserCreationForm(BaseUserCreationForm):
    class Meta:
        model = AppUser
        fields = (
            "email",
            "first_name",
            "last_name",
        )


class CustomAppUserChangeForm(UserChangeForm):
    class Meta:
        model = AppUser
        fields = "__all__"