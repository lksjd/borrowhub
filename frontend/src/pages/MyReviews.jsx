import { useCallback, useEffect, useState } from "react";

import useAuth from "../hooks/useAuth";
import { reviewsApi } from "../api/reviewsApi";

import ReviewCard from "../components/reviews/ReviewCard";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";

import { getErrorMessage } from "../utils/errors";

export default function MyReviews() {
    const { user } = useAuth();

    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    const loadReviews = useCallback(async () => {
        const results = [];
        let page = 1;

        while (true) {
            const { data } =
                await reviewsApi.getReviews({ page });

            results.push(...(data.results ?? data));

            if (!data.next) {
                break;
            }

            page++;
        }

        setReviews(
            results.filter((review) => {
                const authorId =
                    review.author?.id ?? review.author;

                return (
                    String(authorId) === String(user.id)
                );
            })
        );
    }, [user.id]);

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

            setReviews((previous) =>
                previous.filter(
                    (review) => review.id !== id
                )
            );
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setDeletingId(null);
        }
    }

    if (loading) {
        return <Loading />;
    }

    return (
        <section>
            <h1>My reviews</h1>

            <p>
                Manage the reviews you have written.
            </p>

            <ErrorMessage message={error} />

            {!reviews.length && !error && (
                <div className="empty-state">
                    <h2>No reviews yet</h2>

                    <p>
                        You can write reviews after
                        completing a booking.
                    </p>
                </div>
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
        </section>
    );
}