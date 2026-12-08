import { useContext } from "react";

import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
} from "vitest";

import {
    renderHook,
    act,
    waitFor,
} from "@testing-library/react";

import {
    FavoritesContext,
    FavoritesProvider,
} from "./FavoritesContext";

import { favoritesApi } from "../api/favoritesApi";
import useAuth from "../hooks/useAuth";


vi.mock("../hooks/useAuth", () => ({
    default: vi.fn(),
}));

vi.mock("../api/favoritesApi", () => ({
    favoritesApi: {
        getFavorites: vi.fn(),
        addFavorite: vi.fn(),
        removeFavorite: vi.fn(),
    },
}));


async function renderFavorites() {
    const hook = renderHook(
        () => useContext(FavoritesContext),
        {
            wrapper: FavoritesProvider,
        }
    );

    await waitFor(() => {
        expect(hook.result.current.loading)
            .toBe(false);
    });

    return hook;
}


describe("FavoritesProvider", () => {
    beforeEach(() => {
        useAuth.mockReturnValue({
            user: { id: 1 },
            isAuthenticated: true,
        });

        favoritesApi.getFavorites.mockResolvedValue({
            data: {
                results: [],
                next: null,
            },
        });
    });

    it("loads existing favorites", async () => {
        favoritesApi.getFavorites.mockResolvedValue({
            data: {
                results: [
                    { id: 1, item: { id: 10 } },
                ],
                next: null,
            },
        });

        const { result } = await renderFavorites();

        expect(result.current.isFavorite(10))
            .toBe(true);

        expect(result.current.isFavorite(20))
            .toBe(false);
    });

    it("adds an item to favorites", async () => {
        favoritesApi.addFavorite.mockResolvedValue({
            data: {
                id: 1,
                item: { id: 10 },
            },
        });

        const { result } = await renderFavorites();

        await act(async () => {
            await result.current.toggleFavorite(10);
        });

        expect(favoritesApi.addFavorite)
            .toHaveBeenCalledWith(10);

        expect(result.current.isFavorite(10))
            .toBe(true);
    });

    it("removes an item from favorites", async () => {
        favoritesApi.getFavorites.mockResolvedValue({
            data: {
                results: [
                    { id: 1, item: { id: 10 } },
                ],
                next: null,
            },
        });

        favoritesApi.removeFavorite.mockResolvedValue({});

        const { result } = await renderFavorites();

        await act(async () => {
            await result.current.toggleFavorite(10);
        });

        expect(favoritesApi.removeFavorite)
            .toHaveBeenCalledWith(10);

        expect(result.current.isFavorite(10))
            .toBe(false);
    });

    it("does not allow unauthenticated users to add favorites", async () => {
        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: false,
        });

        const { result } = await renderFavorites();

        await act(async () => {
            await result.current.toggleFavorite(10);
        });

        expect(favoritesApi.addFavorite)
            .not.toHaveBeenCalled();

        expect(result.current.favorites)
            .toHaveLength(0);
    });

    it("clears favorites after logout", async () => {
        favoritesApi.getFavorites.mockResolvedValue({
            data: {
                results: [
                    { id: 1, item: { id: 10 } },
                ],
                next: null,
            },
        });

        const { result, rerender } =
            await renderFavorites();

        expect(result.current.isFavorite(10))
            .toBe(true);

        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: false,
        });

        rerender();

        await waitFor(() => {
            expect(result.current.favorites)
                .toHaveLength(0);
        });
    });

    it("loads favorites from multiple pages", async () => {
        favoritesApi.getFavorites
            .mockResolvedValueOnce({
                data: {
                    results: [
                        { id: 1, item: { id: 10 } },
                    ],
                    next: "/favorites/?page=2",
                },
            })
            .mockResolvedValueOnce({
                data: {
                    results: [
                        { id: 2, item: { id: 20 } },
                    ],
                    next: null,
                },
            });

        const { result } = await renderFavorites();

        expect(favoritesApi.getFavorites)
            .toHaveBeenCalledTimes(2);

        expect(favoritesApi.getFavorites)
            .toHaveBeenCalledWith({ page: 2 });

        expect(result.current.favorites)
            .toHaveLength(2);
    });

    it("does not add an item locally when the API request fails", async () => {
        favoritesApi.addFavorite.mockRejectedValueOnce(
            new Error("Failed to add favorite")
        );

        const { result } = await renderFavorites();

        expect(result.current.isFavorite(10)).toBe(false);

        await act(async () => {
            await expect(
                result.current.toggleFavorite(10)
            ).rejects.toThrow("Failed to add favorite");
        });

        expect(favoritesApi.addFavorite)
            .toHaveBeenCalledWith(10);

        expect(result.current.isFavorite(10))
            .toBe(false);

        expect(result.current.favorites)
            .toHaveLength(0);

        expect(result.current.pendingIds.size)
            .toBe(0);
    });

    it("preserves a favorite when the removal request fails", async () => {
        favoritesApi.getFavorites.mockResolvedValue({
            data: {
                results: [
                    {
                        id: 1,
                        item: { id: 10 },
                    },
                ],
                next: null,
            },
        });

        favoritesApi.removeFavorite.mockRejectedValueOnce(
            new Error("Failed to remove favorite")
        );

        const { result } = await renderFavorites();

        expect(result.current.isFavorite(10))
            .toBe(true);

        await act(async () => {
            await expect(
                result.current.toggleFavorite(10)
            ).rejects.toThrow("Failed to remove favorite");
        });

        expect(favoritesApi.removeFavorite)
            .toHaveBeenCalledWith(10);

        expect(result.current.isFavorite(10))
            .toBe(true);

        expect(result.current.favorites)
            .toHaveLength(1);

        expect(result.current.pendingIds.size)
            .toBe(0);
    });
});