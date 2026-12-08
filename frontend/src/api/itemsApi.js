
import client from "./client";

export const itemsApi = {
    getCategories: () =>
        client.get("categories/"),

    getItems: (params = {}) =>
        client.get("items/", { params }),

    getItem: (id) =>
        client.get(`items/${id}/`),

    getMyItems: (params = {}) =>
        client.get("items/my-items/", { params }),

    createItem: (data) =>
        client.post("items/", data),

    updateItem: (id, data) =>
        client.patch(`items/${id}/`, data),

    deleteItem: (id) =>
        client.delete(`items/${id}/`),

    uploadImage: (id, image, isPrimary = false) => {
        const formData = new FormData();

        formData.append("image", image);
        formData.append("is_primary", isPrimary);

        return client.post(
            `items/${id}/images/`,
            formData
        );
    },

    deleteImage: (itemId, imageId) =>
        client.delete(`items/${itemId}/images/${imageId}/`),

    checkAvailability: (id, params) =>
        client.get(`items/${id}/availability/`, {
            params,
        }),

    getReservations: (id) =>
        client.get(`items/${id}/reservations/`),
};