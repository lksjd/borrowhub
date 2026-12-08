import tempfile

from io import BytesIO

from PIL import Image

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from ..models import Category, Item, ItemImage


User = get_user_model()


class ItemImageAPITests(APITestCase):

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

        category = Category.objects.create(
            name="Tools",
            slug="tools",
        )

        cls.item = Item.objects.create(
            owner=cls.owner,
            category=category,
            title="Drill",
            description="Cordless drill.",
            city="Plovdiv",
        )

    def setUp(self):
        media_directory = tempfile.TemporaryDirectory()

        self.addCleanup(media_directory.cleanup)

        self.enterContext(
            self.settings(MEDIA_ROOT=media_directory.name)
        )

        self.images_url = reverse(
            "items:item-images",
            kwargs={"item_id": self.item.pk},
        )

        self.client.force_authenticate(user=self.owner)

    def create_test_image(self):
        buffer = BytesIO()

        Image.new("RGB", (100, 100)).save(
            buffer,
            format="JPEG",
        )

        return SimpleUploadedFile(
            "test.jpg",
            buffer.getvalue(),
            content_type="image/jpeg",
        )

    def upload_image(self, is_primary=False):
        return self.client.post(
            self.images_url,
            {
                "image": self.create_test_image(),
                "is_primary": is_primary,
            },
            format="multipart",
        )

    def test_first_image_becomes_primary(self):
        response = self.upload_image()

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(self.item.images.get().is_primary)

    def test_new_primary_image_replaces_previous(self):
        self.upload_image()

        response = self.upload_image(is_primary=True)

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        primary_images = self.item.images.filter(
            is_primary=True
        )

        self.assertEqual(primary_images.count(), 1)
        self.assertEqual(
            primary_images.get().pk,
            response.data["id"],
        )

    def test_maximum_five_images(self):
        for _ in range(5):
            self.assertEqual(
                self.upload_image().status_code,
                status.HTTP_201_CREATED,
            )

        response = self.upload_image()

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(self.item.images.count(), 5)

    def test_other_user_cannot_upload_image(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.upload_image()

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_deleting_primary_promotes_another_image(self):
        first = self.upload_image()
        second = self.upload_image()

        delete_url = reverse(
            "items:item-image-delete",
            kwargs={
                "item_id": self.item.pk,
                "pk": first.data["id"],
            },
        )

        response = self.client.delete(delete_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        replacement = ItemImage.objects.get(
            pk=second.data["id"]
        )

        self.assertTrue(replacement.is_primary)
        
    def test_second_image_is_not_primary_by_default(self):
        first = self.upload_image()
        second = self.upload_image()

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)

        primary = self.item.images.get(is_primary=True)

        self.assertEqual(primary.pk, first.data["id"])

        secondary = ItemImage.objects.get(pk=second.data["id"])

        self.assertFalse(secondary.is_primary)
    
    def test_other_user_cannot_delete_image(self):
        image = self.upload_image()

        self.assertEqual(image.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.other_user)

        delete_url = reverse(
            "items:item-image-delete",
            kwargs={
                "item_id": self.item.pk,
                "pk": image.data["id"],
            },
        )

        response = self.client.delete(delete_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.assertTrue(
            ItemImage.objects.filter(pk=image.data["id"]).exists()
        )
    
    def test_deleting_non_primary_preserves_primary(self):
        first = self.upload_image()
        second = self.upload_image()

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)

        delete_url = reverse(
            "items:item-image-delete",
            kwargs={
                "item_id": self.item.pk,
                "pk": second.data["id"],
            },
        )

        response = self.client.delete(delete_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            ItemImage.objects.filter(pk=second.data["id"]).exists()
        )

        primary = self.item.images.get(is_primary=True)

        self.assertEqual(primary.pk, first.data["id"])
        self.assertEqual(self.item.images.count(), 1)
    
    def test_oversized_image_is_rejected(self):
        image = self.create_test_image()

        oversized_image = SimpleUploadedFile(
            "oversized.jpg",
            image.read() + b"\x00" * (5 * 1024 * 1024),
            content_type="image/jpeg",
        )

        response = self.client.post(
            self.images_url,
            {
                "image": oversized_image,
                "is_primary": False,
            },
            format="multipart",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertIn("image", response.data)
        self.assertFalse(self.item.images.exists())
