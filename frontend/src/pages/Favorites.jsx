import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";

import useFavorites from "../hooks/useFavorites";
import { itemsApi } from "../api/itemsApi";

import ItemCard from "../components/items/ItemCard";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";

import { getErrorMessage } from "../utils/errors";

export default function Favorites() {
    const {
        favorites,
        loading,
        error: favoritesError,
    } = useFavorites();

    const [items, setItems] = useState([]);
    const [loadingItems, setLoadingItems] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (loading) return;

        let active = true;

        async function loadItems() {
            setLoadingItems(true);
            setError("");

            try {
                const results = await Promise.allSettled(
                    favorites.map(async (favorite) => {
                        if (
                            typeof favorite.item === "object" &&
                            favorite.item?.title
                        ) {
                            return favorite.item;
                        }

                        const id =
                            favorite.item?.id ?? favorite.item;

                        const { data } =
                            await itemsApi.getItem(id);

                        return data;
                    })
                );

                if (!active) return;

                setItems(
                    results
                        .filter(
                            (result) =>
                                result.status === "fulfilled"
                        )
                        .map((result) => result.value)
                );

                if (
                    results.some(
                        (result) =>
                            result.status === "rejected"
                    )
                ) {
                    setError(
                        "Some saved items could not be loaded."
                    );
                }
            } catch (error) {
                if (active) {
                    setError(getErrorMessage(error));
                }
            } finally {
                if (active) {
                    setLoadingItems(false);
                }
            }
        }

        loadItems();

        return () => {
            active = false;
        };
    }, [favorites, loading]);

    if (loading || loadingItems) {
        return <Loading />;
    }

    return (
        <section>
            <div className="section-header">
                <h1>My favorites</h1>

                <span>
                    {favorites.length} saved items
                </span>
            </div>

            <ErrorMessage
                message={
                    favoritesError
                        ? getErrorMessage(favoritesError)
                        : error
                }
            />

            {!favorites.length && !favoritesError ? (
                <div className="empty-state">
                    <Heart size={48} />

                    <h2>No favorites yet</h2>

                    <p>
                        Save items you are interested in
                        borrowing later.
                    </p>

                    <Link
                        className="button"
                        to="/items"
                    >
                        Explore items
                    </Link>
                </div>
            ) : (
                <div className="items-grid">
                    {items.map((item) => (
                        <ItemCard
                            key={item.id}
                            item={item}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}