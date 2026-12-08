from django.conf import settings
from django.db import models


class Favorite(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorites",
    )

    item = models.ForeignKey(
        "items.Item",
        on_delete=models.CASCADE,
        related_name="favorites",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-pk"]

        constraints = [
            models.UniqueConstraint(
                fields=["user", "item"],
                name="unique_user_favorite_item",
            ),
        ]

    def __str__(self):
        return f"{self.user} - {self.item}"