import client from "./client";

export const bookingsApi = {
    getBookings: (params = {}) =>
        client.get("bookings/", { params }),

    getBooking: (id) =>
        client.get(`bookings/${id}/`),

    createBooking: (data) =>
        client.post("bookings/", data),

    approveBooking: (id) =>
        client.post(`bookings/${id}/approve/`),

    rejectBooking: (id) =>
        client.post(`bookings/${id}/reject/`),

    cancelBooking: (id) =>
        client.post(`bookings/${id}/cancel/`),

    borrowItem: (id) =>
        client.post(`bookings/${id}/borrow/`),

    completeBooking: (id) =>
        client.post(`bookings/${id}/complete/`),
};