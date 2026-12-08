import {
    createContext,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { favoritesApi } from "../api/favoritesApi";
import useAuth from "../hooks/useAuth";

export const FavoritesContext = createContext(null);

function getItemId(favorite) {
    return favorite.item?.id ?? favorite.item;
}

export function FavoritesProvider({ children }) {
    const { user, isAuthenticated } = useAuth();

    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [pendingIds, setPendingIds] = useState(
        new Set()
    );

    const pendingRef = useRef(new Set());
    const sessionRef = useRef(0);

    const loadFavorites = useCallback(async () => {
        const session = sessionRef.current;

        const results = [];
        let page = 1;

        while (true) {
            const { data } =
                await favoritesApi.getFavorites({ page });

            results.push(...(data.results ?? data));

            if (!data.next) {
                break;
            }

            page++;
        }

        if (session === sessionRef.current) {
            setFavorites(results);
        }
    }, []);

    useEffect(() => {
        const session = ++sessionRef.current;

        setFavorites([]);
        setError(null);

        pendingRef.current.clear();
        setPendingIds(new Set());

        if (!isAuthenticated) {
            setLoading(false);
            return;
        }

        setLoading(true);

        loadFavorites()
            .catch((error) => {
                if (session === sessionRef.current) {
                    setError(error);
                }
            })
            .finally(() => {
                if (session === sessionRef.current) {
                    setLoading(false);
                }
            });

        return () => {
            sessionRef.current++;
        };
    }, [isAuthenticated, user?.id, loadFavorites]);

    function isFavorite(itemId) {
        return favorites.some(
            (favorite) =>
                String(getItemId(favorite)) ===
                String(itemId)
        );
    }

    async function toggleFavorite(itemId) {
        const id = String(itemId);
        const session = sessionRef.current;

        if (
            !isAuthenticated ||
            loading ||
            pendingRef.current.has(id)
        ) {
            return;
        }

        pendingRef.current.add(id);
        setPendingIds(new Set(pendingRef.current));

        try {
            if (isFavorite(itemId)) {
                await favoritesApi.removeFavorite(itemId);

                if (session !== sessionRef.current) return;

                setFavorites((previous) =>
                    previous.filter(
                        (favorite) =>
                            String(getItemId(favorite)) !== id
                    )
                );
            } else {
                const { data } =
                    await favoritesApi.addFavorite(itemId);

                if (session !== sessionRef.current) return;

                setFavorites((previous) => [
                    ...previous.filter(
                        (favorite) =>
                            String(getItemId(favorite)) !== id
                    ),
                    data?.item != null
                        ? data
                        : { item: itemId },
                ]);
            }
        } finally {
            if (session === sessionRef.current) {
                pendingRef.current.delete(id);

                setPendingIds(
                    new Set(pendingRef.current)
                );
            }
        }
    }

    return (
        <FavoritesContext.Provider
            value={{
                favorites,
                loading,
                error,
                pendingIds,
                isFavorite,
                toggleFavorite,
                loadFavorites,
            }}
        >
            {children}
        </FavoritesContext.Provider>
    );
}