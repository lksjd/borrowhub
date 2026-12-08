import client from "./client";

export const favoritesApi = {
    getFavorites: (params = {}) =>
        client.get("favorites/", { params }),

    addFavorite: (itemId) =>
        client.put(`favorites/${itemId}/`),

    removeFavorite: (itemId) =>
        client.delete(`favorites/${itemId}/`),
};