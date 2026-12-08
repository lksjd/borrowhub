from django.shortcuts import get_object_or_404
from django.db.models import Prefetch

from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from items.models import Item

from .models import Favorite
from .serializers import FavoriteSerializer
from .services import (
    FavoriteError,
    add_favorite,
    remove_favorite,
)


class FavoriteListView(generics.ListAPIView):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        items = (
            Item.objects
            .with_details()
            .with_ratings()
            .with_favorite_status(user)
        )

        return (
            Favorite.objects
            .filter(
                user=user,
                item__status=Item.Status.ACTIVE,
            )
            .prefetch_related(
                Prefetch("item", queryset=items)
            )
        )


class FavoriteItemView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, item_id):
        item = get_object_or_404(
            Item,
            pk=item_id,
            status=Item.Status.ACTIVE,
        )

        try:
            favorite, created = add_favorite(
                user=request.user,
                item=item,
            )

        except FavoriteError as error:
            raise ValidationError(
                {"detail": str(error)}
            ) from error

        favorite.item = (
            Item.objects
            .with_details()
            .with_ratings()
            .with_favorite_status(request.user)
            .get(pk=item.pk)
        )
        
        serializer = FavoriteSerializer(
            favorite,
            context={"request": request},
        )

        return Response(
            serializer.data,
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )

    def delete(self, request, item_id):
        remove_favorite(
            user=request.user,
            item_id=item_id,
        )

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )