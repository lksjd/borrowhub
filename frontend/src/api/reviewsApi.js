import client from "./client";

export const reviewsApi = {
    getReviews: (params = {}) =>
        client.get("reviews/", { params }),

    getReview: (id) =>
        client.get(`reviews/${id}/`),

    createReview: (data) =>
        client.post("reviews/", data),

    updateReview: (id, data) =>
        client.patch(`reviews/${id}/`, data),

    deleteReview: (id) =>
        client.delete(`reviews/${id}/`),

    getItemReviews: (itemId, params = {}) =>
        client.get(`items/${itemId}/reviews/`, {
            params,
        }),

    getUserReputation: (userId) =>
        client.get(`users/${userId}/reputation/`),

    uploadImage: (reviewId, image) => {
        const formData = new FormData();

        formData.append("image", image);

        return client.post(
            `reviews/${reviewId}/images/`,
            formData
        );
    },

    deleteImage: (reviewId, imageId) =>
        client.delete(
            `reviews/${reviewId}/images/${imageId}/`
        ),
};