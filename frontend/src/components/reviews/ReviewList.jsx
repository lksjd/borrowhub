import { useCallback, useEffect, useState } from "react";

import { reviewsApi } from "../../api/reviewsApi";
import { getErrorMessage } from "../../utils/errors";

import ReviewCard from "./ReviewCard";
import Loading from "../common/Loading";
import ErrorMessage from "../common/ErrorMessage";

export default function ReviewList({
    itemId,
    onReviewChange,
}) {
    const [reviews, setReviews] = useState([]);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    const loadReviews = useCallback(async () => {
        const { data } =
            await reviewsApi.getItemReviews(itemId, {
                page,
            });

        setReviews(data.results ?? data);
        setHasNext(Boolean(data.next));
    }, [itemId, page]);

    useEffect(() => {
        setLoading(true);
        setError("");

        loadReviews()
            .catch((error) =>
                setError(getErrorMessage(error))
            )
            .finally(() => setLoading(false));
    }, [loadReviews]);

    async function handleDelete(id) {
        if (!window.confirm("Delete this review?")) {
            return;
        }

        setDeletingId(id);
        setError("");

        try {
            await reviewsApi.deleteReview(id);

            if (reviews.length === 1 && page > 1) {
                setPage((previous) => previous - 1);
            } else {
                await loadReviews();
            }

            await onReviewChange?.();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <section className="reviews-section">
            <h2>Reviews</h2>

            <ErrorMessage message={error} />

            {loading ? (
                <Loading />
            ) : (
                <>
                    {!reviews.length && !error && (
                        <p>
                            This item has not been reviewed yet.
                        </p>
                    )}

                    <div className="reviews-list">
                        {reviews.map((review) => (
                            <ReviewCard
                                key={review.id}
                                review={review}
                                onDelete={handleDelete}
                                deleting={
                                    deletingId === review.id
                                }
                            />
                        ))}
                    </div>

                    {(page > 1 || hasNext) && (
                        <div className="pagination">
                            <button
                                disabled={page === 1}
                                onClick={() =>
                                    setPage(page - 1)
                                }
                            >
                                Previous
                            </button>

                            <span>Page {page}</span>

                            <button
                                disabled={!hasNext}
                                onClick={() =>
                                    setPage(page + 1)
                                }
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}