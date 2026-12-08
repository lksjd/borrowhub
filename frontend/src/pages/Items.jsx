import { useEffect, useState } from "react";

import { itemsApi } from "../api/itemsApi";
import ItemCard from "../components/items/ItemCard";
import ItemFilters from "../components/items/ItemFilters";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

export default function Items() {
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);

    const [filters, setFilters] = useState({
        search: "",
        category: "",
        city: "",
        ordering: "-created_at",
        condition: "",
        page: 1,
    });

    const [hasNext, setHasNext] = useState(false);
    const [hasPrevious, setHasPrevious] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        itemsApi.getCategories()
            .then(({ data }) =>
                setCategories(data.results ?? data)
            )
            .catch((error) =>
                setError(getErrorMessage(error))
            );
    }, []);

    useEffect(() => {
        let active = true;

        setLoading(true);
        setError("");

        const params = Object.fromEntries(
            Object.entries(filters).filter(
                ([, value]) => value !== ""
            )
        );

        itemsApi.getItems(params)
            .then(({ data }) => {
                if (!active) return;

                setItems(data.results ?? data);
                setHasNext(Boolean(data.next));
                setHasPrevious(Boolean(data.previous));
            })
            .catch((error) => {
                if (active) {
                    setError(getErrorMessage(error));
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [filters]);

    function changePage(page) {
        setFilters((previous) => ({
            ...previous,
            page,
        }));
    }

    return (
        <section>
            <h1>Explore items</h1>

            <p>
                Find something you need in your community.
            </p>

            <ItemFilters
                filters={filters}
                categories={categories}
                onChange={setFilters}
            />

            <ErrorMessage message={error} />

            {loading ? (
                <Loading />
            ) : (
                <>
                    <div className="items-grid">
                        {items.map((item) => (
                            <ItemCard
                                key={item.id}
                                item={item}
                            />
                        ))}
                    </div>

                    {!items.length && !error && (
                        <p>No items found.</p>
                    )}

                    <div className="pagination">
                        <button
                            disabled={!hasPrevious}
                            onClick={() =>
                                changePage(filters.page - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>Page {filters.page}</span>

                        <button
                            disabled={!hasNext}
                            onClick={() =>
                                changePage(filters.page + 1)
                            }
                        >
                            Next
                        </button>
                    </div>
                </>
            )}
        </section>
    );
}