import {
    createContext,
    useCallback,
    useEffect,
    useState,
} from "react";

import { authApi } from "../api/authApi";

import {
    ACCESS_TOKEN,
    REFRESH_TOKEN,
} from "../utils/constants";

import {
    getSessionVersion,
    invalidateSession,
    isCurrentSession,
} from "../utils/authSession";


export const AuthContext = createContext(null);


export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const clearSession = useCallback(() => {
        invalidateSession();

        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem(REFRESH_TOKEN);

        setUser(null);
    }, []);

    const refreshUser = useCallback(async () => {
        const sessionVersion = getSessionVersion();

        const { data } = await authApi.getCurrentUser();

        if (!isCurrentSession(sessionVersion)) {
            throw new Error("Authentication session has changed.");
        }

        setUser(data);

        return data;
    }, []);

    useEffect(() => {
        async function initializeAuth() {
            const sessionVersion = getSessionVersion();

            try {
                const access = localStorage.getItem(ACCESS_TOKEN);

                if (access) {
                    await refreshUser();
                }
            } catch {
                if (isCurrentSession(sessionVersion)) {
                    clearSession();
                }
            } finally {
                setLoading(false);
            }
        }

        window.addEventListener("auth:expired", clearSession);

        initializeAuth();

        return () => {
            window.removeEventListener(
                "auth:expired",
                clearSession
            );
        };
    }, [clearSession, refreshUser]);

    async function login(credentials) {
        clearSession();

        const sessionVersion = getSessionVersion();

        try {
            const { data } = await authApi.login(credentials);

            if (!isCurrentSession(sessionVersion)) {
                throw new Error(
                    "Authentication session has changed."
                );
            }

            localStorage.setItem(ACCESS_TOKEN, data.access);
            localStorage.setItem(REFRESH_TOKEN, data.refresh);

            return await refreshUser();

        } catch (error) {
            if (isCurrentSession(sessionVersion)) {
                clearSession();
            }

            throw error;
        }
    }

    async function register(data) {
        const sessionVersion = getSessionVersion();

        await authApi.register(data);

        if (!isCurrentSession(sessionVersion)) {
            throw new Error("Authentication session has changed.");
        }

        return login({
            email: data.email,
            password: data.password,
        });
    }

    async function logout() {
        const refresh = localStorage.getItem(REFRESH_TOKEN);

        clearSession();

        if (refresh) {
            await authApi.logout(refresh);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                login,
                register,
                logout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}