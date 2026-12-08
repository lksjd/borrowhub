from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from items.models import Category, Item

from .models import Favorite


User = get_user_model()


class FavoriteTests(APITestCase):

    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user(
            email="owner@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        cls.user = User.objects.create_user(
            email="user@example.com",
            password="BorrowHub2026!",
            first_name="Jane",
            last_name="Smith",
        )

        category = Category.objects.create(
            name="Tools",
            slug="tools",
        )

        cls.item = Item.objects.create(
            owner=cls.owner,
            category=category,
            title="Cordless Drill",
            description="18V drill.",
            city="Plovdiv",
        )

    def setUp(self):
        self.url = reverse(
            "favorites:favorite-item",
            kwargs={"item_id": self.item.pk},
        )

        self.list_url = reverse(
            "favorites:favorite-list"
        )

        self.client.force_authenticate(
            user=self.user
        )

    def test_add_favorite(self):
        response = self.client.put(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            Favorite.objects.filter(
                user=self.user,
                item=self.item,
            ).exists()
        )

    def test_add_favorite_is_idempotent(self):
        self.client.put(self.url)
        response = self.client.put(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            Favorite.objects.count(),
            1,
        )

    def test_remove_favorite(self):
        self.client.put(self.url)

        response = self.client.delete(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            Favorite.objects.exists()
        )

    def test_remove_nonexistent_favorite(self):
        response = self.client.delete(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

    def test_cannot_favorite_own_item(self):
        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.put(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_favorites_require_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.list_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_favorites_are_private(self):
        Favorite.objects.create(
            user=self.user,
            item=self.item,
        )

        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.get(self.list_url)

        self.assertEqual(response.data["count"], 0)

    def test_inactive_favorites_are_hidden(self):
        Favorite.objects.create(
            user=self.user,
            item=self.item,
        )

        self.item.status = Item.Status.INACTIVE
        self.item.save(update_fields=["status"])

        response = self.client.get(self.list_url)

        self.assertEqual(response.data["count"], 0)
        self.assertEqual(Favorite.objects.count(), 1)

    def test_database_prevents_duplicate_favorites(self):
        Favorite.objects.create(
            user=self.user,
            item=self.item,
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Favorite.objects.create(
                    user=self.user,
                    item=self.item,
                )
