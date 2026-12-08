import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach,
} from "vitest";

import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { invalidateSession } from "../utils/authSession";

import client from "./client";

import {
    ACCESS_TOKEN,
    REFRESH_TOKEN,
} from "../utils/constants";


describe("API client authentication", () => {
    let apiMock;
    let axiosMock;

    const refreshUrl =
        /auth\/token\/refresh\/$/;

    beforeEach(() => {
        invalidateSession();

        apiMock = new MockAdapter(client);
        axiosMock = new MockAdapter(axios);
    });

    afterEach(() => {
        apiMock.restore();
        axiosMock.restore();
    });

    it("attaches the access token to requests", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "access-token"
        );

        apiMock.onGet("auth/me/").reply((config) => {
            expect(config.headers.Authorization)
                .toBe("Bearer access-token");

            return [200, { id: 1 }];
        });

        await client.get("auth/me/");
    });

    it("refreshes an expired access token", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "expired-access"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "valid-refresh"
        );

        apiMock.onGet("auth/me/").replyOnce(401);

        axiosMock.onPost(refreshUrl).reply(200, {
            access: "new-access",
            refresh: "new-refresh",
        });

        apiMock.onGet("auth/me/").reply(200, {
            id: 1,
        });

        const response = await client.get("auth/me/");

        expect(response.status).toBe(200);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBe("new-access");

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBe("new-refresh");

        expect(apiMock.history.get).toHaveLength(2);
    });

    it("clears the session when token refresh fails", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "expired-access"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "expired-refresh"
        );

        apiMock.onGet("auth/me/").reply(401);
        axiosMock.onPost(refreshUrl).reply(401);

        const expiredHandler = vi.fn();

        window.addEventListener(
            "auth:expired",
            expiredHandler
        );

        try {
            await expect(
                client.get("auth/me/")
            ).rejects.toThrow();

            expect(localStorage.getItem(ACCESS_TOKEN))
                .toBeNull();

            expect(localStorage.getItem(REFRESH_TOKEN))
                .toBeNull();

            expect(expiredHandler)
                .toHaveBeenCalledTimes(1);
        } finally {
            window.removeEventListener(
                "auth:expired",
                expiredHandler
            );
        }
    });

    it("does not refresh tokens after failed login", async () => {
        localStorage.setItem(
            REFRESH_TOKEN,
            "existing-refresh"
        );

        apiMock.onPost("auth/login/").reply(401);

        await expect(
            client.post("auth/login/", {
                email: "john@example.com",
                password: "wrong-password",
            })
        ).rejects.toThrow();

        expect(axiosMock.history.post)
            .toHaveLength(0);
    });

    it("does not restore tokens after logout", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "expired-access"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "valid-refresh"
        );

        let resolveRefresh;

        apiMock.onGet("auth/me/").replyOnce(401);

        apiMock.onGet("auth/me/").reply(200, {
            id: 1,
        });

        axiosMock.onPost(refreshUrl).reply(() => {
            return new Promise((resolve) => {
                resolveRefresh = resolve;
            });
        });

        const request = client
            .get("auth/me/")
            .catch((error) => error);

        await vi.waitFor(() => {
            expect(resolveRefresh)
                .toBeTypeOf("function");
        });

        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem(REFRESH_TOKEN);

        resolveRefresh([
            200,
            {
                access: "new-access",
                refresh: "new-refresh",
            },
        ]);

        await request;

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBeNull();

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBeNull();

        expect(apiMock.history.get)
            .toHaveLength(1);
    });

    it("does not overwrite a new session with an old refresh response", async () => {
        localStorage.setItem(ACCESS_TOKEN, "old-access");
        localStorage.setItem(REFRESH_TOKEN, "old-refresh");

        let resolveRefresh;

        apiMock.onGet("auth/me/").replyOnce(401);

        axiosMock.onPost(refreshUrl).reply(() => {
            return new Promise((resolve) => {
                resolveRefresh = resolve;
            });
        });

        const request = client
            .get("auth/me/")
            .catch((error) => error);

        await vi.waitFor(() => {
            expect(resolveRefresh).toBeTypeOf("function");
        });

        invalidateSession();

        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem(REFRESH_TOKEN);

        invalidateSession();

        localStorage.setItem(ACCESS_TOKEN, "new-user-access");
        localStorage.setItem(REFRESH_TOKEN, "new-user-refresh");

        resolveRefresh([
            200,
            {
                access: "old-user-refreshed-access",
                refresh: "old-user-refreshed-refresh",
            },
        ]);

        const result = await request;

        expect(result).toBeInstanceOf(Error);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBe("new-user-access");

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBe("new-user-refresh");

        expect(apiMock.history.get).toHaveLength(1);
    });

    it("does not clear a new session when an old refresh fails", async () => {
        localStorage.setItem(ACCESS_TOKEN, "old-access");
        localStorage.setItem(REFRESH_TOKEN, "old-refresh");

        let resolveRefresh;

        apiMock.onGet("auth/me/").replyOnce(401);

        axiosMock.onPost(refreshUrl).reply(() => {
            return new Promise((resolve) => {
                resolveRefresh = resolve;
            });
        });

        const expiredHandler = vi.fn();

        window.addEventListener(
            "auth:expired",
            expiredHandler
        );

        try {
            const request = client
                .get("auth/me/")
                .catch((error) => error);

            await vi.waitFor(() => {
                expect(resolveRefresh).toBeTypeOf("function");
            });

            // Simulate logout and a new login.
            invalidateSession();

            localStorage.removeItem(ACCESS_TOKEN);
            localStorage.removeItem(REFRESH_TOKEN);

            invalidateSession();

            localStorage.setItem(
                ACCESS_TOKEN,
                "new-user-access"
            );

            localStorage.setItem(
                REFRESH_TOKEN,
                "new-user-refresh"
            );

            // The previous refresh request fails.
            resolveRefresh([
                401,
                { detail: "Token is invalid" },
            ]);

            const result = await request;

            expect(result).toBeInstanceOf(Error);

            expect(localStorage.getItem(ACCESS_TOKEN))
                .toBe("new-user-access");

            expect(localStorage.getItem(REFRESH_TOKEN))
                .toBe("new-user-refresh");

            expect(expiredHandler)
                .not.toHaveBeenCalled();

        } finally {
            window.removeEventListener(
                "auth:expired",
                expiredHandler
            );
        }
    });

    it("uses one refresh request for simultaneous 401 responses", async () => {
        localStorage.setItem(ACCESS_TOKEN, "expired-access");
        localStorage.setItem(REFRESH_TOKEN, "valid-refresh");

        let resolveRefresh;
        let unauthorizedRequests = 0;

        function protectedResponse(config) {
            if (
                config.headers.Authorization ===
                "Bearer new-access"
            ) {
                return [200, { success: true }];
            }

            unauthorizedRequests++;

            return [401, { detail: "Token expired" }];
        }

        apiMock.onGet("auth/me/").reply(protectedResponse);
        apiMock.onGet("auth/profile/").reply(protectedResponse);
        apiMock.onGet("favorites/").reply(protectedResponse);

        axiosMock.onPost(refreshUrl).reply(() => {
            return new Promise((resolve) => {
                resolveRefresh = resolve;
            });
        });

        const requests = Promise.all([
            client.get("auth/me/"),
            client.get("auth/profile/"),
            client.get("favorites/"),
        ]);

        await vi.waitFor(() => {
            expect(unauthorizedRequests).toBe(3);

            expect(resolveRefresh)
                .toBeTypeOf("function");
        });

        expect(axiosMock.history.post).toHaveLength(1);

        resolveRefresh([
            200,
            {
                access: "new-access",
                refresh: "new-refresh",
            },
        ]);

        const responses = await requests;

        responses.forEach((response) => {
            expect(response.status).toBe(200);
        });

        expect(axiosMock.history.post).toHaveLength(1);

        expect(apiMock.history.get).toHaveLength(6);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBe("new-access");

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBe("new-refresh");
    });
});