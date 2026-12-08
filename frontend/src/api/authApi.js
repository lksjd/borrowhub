import client from "./client";

export const authApi = {
    register: (data) =>
        client.post("auth/register/", data),

    login: (data) =>
        client.post("auth/login/", data),

    logout: (refresh) =>
        client.post("auth/logout/", { refresh }),

    getCurrentUser: () =>
        client.get("auth/me/"),

    updateCurrentUser: (data) =>
        client.patch("auth/me/", data),

    getProfile: () =>
        client.get("auth/profile/"),

    updateProfile: (data) =>
        client.patch("auth/profile/", data),
};