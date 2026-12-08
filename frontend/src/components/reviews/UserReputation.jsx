import { useEffect, useState } from "react";

import { reviewsApi } from "../../api/reviewsApi";
import { getErrorMessage } from "../../utils/errors";

import RatingSummary from "./RatingSummary";
import Loading from "../common/Loading";
import ErrorMessage from "../common/ErrorMessage";

export default function UserReputation({ userId, borrowerOnly = false }) {
    const [reputation, setReputation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (userId == null) {
            setReputation(null);
            setLoading(false);
            return;
        }

        let active = true;

        setLoading(true);
        setReputation(null);
        setError("");

        reviewsApi.getUserReputation(userId)
            .then(({ data }) => {
                if (active) {
                    setReputation(data);
                }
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
    }, [userId]);

    if (loading) {
        return <Loading />;
    }

    if (error) {
        return <ErrorMessage message={error} />;
    }

    if (userId == null || !reputation) {
        return null;
    }

    function renderRating(rating, count) {
        if (count === 0) {
            return <p>No reviews yet.</p>;
        }

        if (rating == null || count == null) {
            return <p>Rating unavailable.</p>;
        }

        return <RatingSummary averageRating={rating} reviewCount={count} />;
    }

    return (
        <section className="reputation-card">
            <h2>{borrowerOnly ? "Borrower reputation" : "User reputation"}</h2>

            <div className="reputation-grid">
                {!borrowerOnly && (
                    <div className="reputation-stat">
                        <h3>As an owner</h3>
                        {renderRating(
                            reputation.lending_rating,
                            reputation.lending_review_count
                        )}
                    </div>
                )}

                <div className="reputation-stat">
                    {!borrowerOnly && <h3>As a borrower</h3>}
                    {renderRating(
                        reputation.borrowing_rating,
                        reputation.borrowing_review_count
                    )}
                </div>
            </div>
        </section>
    );
}
