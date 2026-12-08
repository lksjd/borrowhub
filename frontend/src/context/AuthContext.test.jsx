import {
    describe,
    it,
    expect,
    vi,
} from "vitest";

import {
    renderHook,
    act,
    waitFor,
} from "@testing-library/react";

import { AuthProvider } from "./AuthContext";
import useAuth from "../hooks/useAuth";
import { authApi } from "../api/authApi";

import {
    ACCESS_TOKEN,
    REFRESH_TOKEN,
} from "../utils/constants";


vi.mock("../api/authApi", () => ({
    authApi: {
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        getCurrentUser: vi.fn(),
    },
}));


const user = {
    id: 1,
    email: "john@example.com",
    first_name: "John",
    last_name: "Smith",
};


async function renderAuth() {
    const hook = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
    });

    await waitFor(() => {
        expect(hook.result.current.loading)
            .toBe(false);
    });

    return hook;
}


describe("AuthProvider", () => {
    it("starts unauthenticated without tokens", async () => {
        const { result } = await renderAuth();

        expect(result.current.user).toBeNull();

        expect(result.current.isAuthenticated)
            .toBe(false);

        expect(authApi.getCurrentUser)
            .not.toHaveBeenCalled();
    });

    it("restores an existing session", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "existing-access"
        );

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        const { result } = await renderAuth();

        expect(result.current.user).toEqual(user);

        expect(result.current.isAuthenticated)
            .toBe(true);
    });

    it("logs in and stores both tokens", async () => {
        authApi.login.mockResolvedValue({
            data: {
                access: "access-token",
                refresh: "refresh-token",
            },
        });

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        const { result } = await renderAuth();

        await act(async () => {
            await result.current.login({
                email: user.email,
                password: "password123",
            });
        });

        expect(result.current.user).toEqual(user);

        expect(result.current.isAuthenticated)
            .toBe(true);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBe("access-token");

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBe("refresh-token");
    });

    it("logs out and clears the session", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "access-token"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "refresh-token"
        );

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        authApi.logout.mockResolvedValue({});

        const { result } = await renderAuth();

        await act(async () => {
            await result.current.logout();
        });

        expect(authApi.logout)
            .toHaveBeenCalledWith("refresh-token");

        expect(result.current.user).toBeNull();

        expect(result.current.isAuthenticated)
            .toBe(false);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBeNull();

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBeNull();
    });

    it("clears the session even when logout fails", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "access-token"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "refresh-token"
        );

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        authApi.logout.mockRejectedValue(
            new Error("Network error")
        );

        const { result } = await renderAuth();

        await act(async () => {
            await expect(
                result.current.logout()
            ).rejects.toThrow("Network error");
        });

        expect(result.current.isAuthenticated)
            .toBe(false);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBeNull();

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBeNull();
    });

    it("automatically logs in after registration", async () => {
        authApi.register.mockResolvedValue({});

        authApi.login.mockResolvedValue({
            data: {
                access: "access-token",
                refresh: "refresh-token",
            },
        });

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        const { result } = await renderAuth();

        const registrationData = {
            first_name: "John",
            last_name: "Smith",
            email: user.email,
            password: "password123",
            password_confirm: "password123",
        };

        await act(async () => {
            await result.current.register(
                registrationData
            );
        });

        expect(authApi.register)
            .toHaveBeenCalledWith(registrationData);

        expect(authApi.login)
            .toHaveBeenCalledWith({
                email: user.email,
                password: "password123",
            });

        expect(result.current.isAuthenticated)
            .toBe(true);
    });

    it("clears the session when authentication expires", async () => {
        localStorage.setItem(
            ACCESS_TOKEN,
            "access-token"
        );

        localStorage.setItem(
            REFRESH_TOKEN,
            "refresh-token"
        );

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        const { result } = await renderAuth();

        act(() => {
            window.dispatchEvent(
                new Event("auth:expired")
            );
        });

        expect(result.current.user).toBeNull();

        expect(result.current.isAuthenticated)
            .toBe(false);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBeNull();

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBeNull();
    });

    it("does not restore the user when a pending profile request finishes after logout", async () => {
        localStorage.setItem(ACCESS_TOKEN, "access-token");
        localStorage.setItem(REFRESH_TOKEN, "refresh-token");

        authApi.getCurrentUser.mockResolvedValue({
            data: user,
        });

        authApi.logout.mockResolvedValue({});

        const { result } = await renderAuth();

        expect(result.current.isAuthenticated).toBe(true);

        let resolveProfile;

        authApi.getCurrentUser.mockImplementationOnce(() => {
            return new Promise((resolve) => {
                resolveProfile = resolve;
            });
        });

        let profileRequest;

        act(() => {
            profileRequest = result.current
                .refreshUser()
                .catch((error) => error);
        });

        await waitFor(() => {
            expect(resolveProfile).toBeTypeOf("function");
        });

        await act(async () => {
            await result.current.logout();
        });

        expect(result.current.isAuthenticated).toBe(false);

        await act(async () => {
            resolveProfile({
                data: user,
            });

            const response = await profileRequest;

            expect(response).toBeInstanceOf(Error);
        });

        expect(result.current.user).toBeNull();

        expect(result.current.isAuthenticated).toBe(false);

        expect(localStorage.getItem(ACCESS_TOKEN))
            .toBeNull();

        expect(localStorage.getItem(REFRESH_TOKEN))
            .toBeNull();
    });
});