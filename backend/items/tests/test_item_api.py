from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from ..models import Category, Item


User = get_user_model()


class ItemAPITests(APITestCase):

    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user(
            email="owner@example.com",
            password="BorrowHub2026!",
            first_name="John",
            last_name="Smith",
        )

        cls.other_user = User.objects.create_user(
            email="other@example.com",
            password="BorrowHub2026!",
            first_name="Jane",
            last_name="Smith",
        )

        cls.category = Category.objects.create(
            name="Tools & DIY",
            slug="tools-diy",
        )

        cls.item = Item.objects.create(
            owner=cls.owner,
            category=cls.category,
            title="Cordless Drill",
            description="18V cordless drill.",
            condition=Item.Condition.GOOD,
            city="Plovdiv",
        )

    def setUp(self):
        self.list_url = reverse("items:item-list")

        self.detail_url = reverse(
            "items:item-detail",
            kwargs={"pk": self.item.pk},
        )

        self.my_items_url = reverse("items:item-my-items")

        self.item_data = {
            "category": self.category.pk,
            "title": "Electric Screwdriver",
            "description": "Rechargeable screwdriver.",
            "condition": "good",
            "city": "Plovdiv",
        }

    def test_public_item_list(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_create_item_authenticated(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.post(
            self.list_url,
            self.item_data,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        item = Item.objects.get(title="Electric Screwdriver")

        self.assertEqual(item.owner, self.owner)

    def test_create_item_unauthenticated(self):
        response = self.client.post(
            self.list_url,
            self.item_data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_owner_can_update_item(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.patch(
            self.detail_url,
            {"title": "Updated Drill"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.item.refresh_from_db()

        self.assertEqual(self.item.title, "Updated Drill")

    def test_other_user_cannot_update_item(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.patch(
            self.detail_url,
            {"title": "Unauthorized Update"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.item.refresh_from_db()

        self.assertEqual(self.item.title, "Cordless Drill")

    def test_owner_can_delete_item(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.delete(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            Item.objects.filter(pk=self.item.pk).exists()
        )

    def test_other_user_cannot_delete_item(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.delete(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_inactive_items_are_hidden(self):
        self.item.status = Item.Status.INACTIVE
        self.item.save(update_fields=["status"])

        response = self.client.get(self.list_url)

        self.assertEqual(response.data["count"], 0)

        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_my_items_includes_inactive_items(self):
        self.item.status = Item.Status.INACTIVE
        self.item.save(update_fields=["status"])

        self.client.force_authenticate(user=self.owner)

        response = self.client.get(self.my_items_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_my_items_excludes_other_users_items(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.get(self.my_items_url)

        self.assertEqual(response.data["count"], 0)

    def test_filter_items_by_category(self):
        other_category = Category.objects.create(
        name="Electronics",
        slug="electronics",
        )

        Item.objects.create(
            owner=self.owner,
            category=other_category,
            title="Laptop",
            description="A laptop.",
            city="Plovdiv",
        )

        response = self.client.get(
            self.list_url,
            {"category": "tools-diy"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"][0]["id"],
            self.item.pk,
        )

    def test_filter_items_by_city(self):
        Item.objects.create(
        owner=self.owner,
        category=self.category,
        title="Hammer",
        description="A hammer.",
        city="Sofia",
        )

        response = self.client.get(
            self.list_url,
            {"city": "plovdiv"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"][0]["id"],
            self.item.pk,
        )

    def test_search_items(self):
        response = self.client.get(
            self.list_url,
            {"search": "drill"},
        )

        self.assertEqual(response.data["count"], 1)

        response = self.client.get(
            self.list_url,
            {"search": "camping tent"},
        )

        self.assertEqual(response.data["count"], 0)
