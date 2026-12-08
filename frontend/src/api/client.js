import axios from "axios";

import {
    ACCESS_TOKEN,
    REFRESH_TOKEN,
} from "../utils/constants";

import {
    getSessionVersion,
    isCurrentSession,
} from "../utils/authSession";


const baseURL = import.meta.env.VITE_API_URL;

const client = axios.create({
    baseURL,
    timeout: 15000,
});

let refreshPromise = null;
let refreshSessionVersion = null;


client.interceptors.request.use((config) => {
    config._sessionVersion ??= getSessionVersion();

    if (!isCurrentSession(config._sessionVersion)) {
        throw new Error("Authentication session has changed.");
    }

    const token = localStorage.getItem(ACCESS_TOKEN);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});


client.interceptors.response.use(
    (response) => {
        if (!isCurrentSession(response.config._sessionVersion)) {
            throw new Error("Authentication session has changed.");
        }

        return response;
    },

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.startsWith("auth/login/") ||
            originalRequest.url?.startsWith("auth/register/") ||
            originalRequest.url?.startsWith("auth/logout/")
        ) {
            return Promise.reject(error);
        }

        const sessionVersion = originalRequest._sessionVersion;

        if (!isCurrentSession(sessionVersion)) {
            return Promise.reject(error);
        }

        const refresh = localStorage.getItem(REFRESH_TOKEN);

        if (!refresh) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            if (
                !refreshPromise ||
                refreshSessionVersion !== sessionVersion
            ) {
                refreshSessionVersion = sessionVersion;

                const promise = axios
                    .post(
                        `${baseURL}auth/token/refresh/`,
                        { refresh },
                        { timeout: 15000 }
                    )
                    .then(({ data }) => {
                        if (
                            !isCurrentSession(sessionVersion) ||
                            localStorage.getItem(REFRESH_TOKEN) !== refresh
                        ) {
                            throw new Error(
                                "Authentication session has changed."
                            );
                        }

                        localStorage.setItem(
                            ACCESS_TOKEN,
                            data.access
                        );

                        if (data.refresh) {
                            localStorage.setItem(
                                REFRESH_TOKEN,
                                data.refresh
                            );
                        }

                        return data.access;
                    })
                    .finally(() => {
                        if (refreshPromise === promise) {
                            refreshPromise = null;
                            refreshSessionVersion = null;
                        }
                    });

                refreshPromise = promise;
            }

            const access = await refreshPromise;

            if (
                !isCurrentSession(sessionVersion) ||
                localStorage.getItem(ACCESS_TOKEN) !== access
            ) {
                return Promise.reject(error);
            }

            originalRequest.headers.Authorization =
                `Bearer ${access}`;

            return client(originalRequest);

        } catch (refreshError) {
            if (
                isCurrentSession(sessionVersion) &&
                localStorage.getItem(REFRESH_TOKEN) === refresh
            ) {
                localStorage.removeItem(ACCESS_TOKEN);
                localStorage.removeItem(REFRESH_TOKEN);

                window.dispatchEvent(
                    new Event("auth:expired")
                );
            }

            return Promise.reject(refreshError);
        }
    }
);


export default client;