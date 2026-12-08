import { useEffect, useState } from "react";

import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";

import { bookingsApi } from "../api/bookingsApi";
import { reviewsApi } from "../api/reviewsApi";

import ReviewForm from "../components/reviews/ReviewForm";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";

import { getErrorMessage } from "../utils/errors";

import {
    BOOKING_STATUS,
    REVIEW_TYPE,
} from "../utils/constants";

export default function CreateReview() {
    const { bookingId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [createdReviewId, setCreatedReviewId] =
        useState(null);

    useEffect(() => {
        bookingsApi.getBooking(bookingId)
            .then(({ data }) => setBooking(data))
            .catch((error) =>
                setError(getErrorMessage(error))
            )
            .finally(() => setLoading(false));
    }, [bookingId]);

    const borrowerId =
        booking?.borrower?.id ?? booking?.borrower;

    const ownerId =
        booking?.owner?.id ??
        booking?.owner ??
        booking?.item?.owner?.id ??
        booking?.item?.owner;

    const isBorrower =
        borrowerId != null &&
        String(borrowerId) === String(user.id);

    const isOwner =
        ownerId != null &&
        String(ownerId) === String(user.id);

    const reviewType = isBorrower
        ? REVIEW_TYPE.ITEM
        : REVIEW_TYPE.BORROWER;

    const canReview =
        booking?.status === BOOKING_STATUS.COMPLETED &&
        (isBorrower || isOwner);

    async function handleSubmit(form, images) {
        if (!canReview) return;

        setSubmitting(true);
        setError("");

        try {
            const { data } =
                await reviewsApi.createReview({
                    booking: booking.id,
                    ...form,
                });

            setCreatedReviewId(data.id);

            for (const image of images) {
                await reviewsApi.uploadImage(
                    data.id,
                    image
                );
            }

            navigate("/my-reviews");
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <Loading />;
    }

    if (!booking) {
        return <ErrorMessage message={error} />;
    }

    if (!canReview) {
        return (
            <ErrorMessage
                message="You cannot review this booking."
            />
        );
    }

    return (
        <section className="form-card">
            <h1>
                {isBorrower
                    ? "Rate the item"
                    : "Review the borrower"}
            </h1>

            <p>
                Share your experience with this
                completed booking.
            </p>

            <ErrorMessage message={error} />

            {createdReviewId ? (
                <p>
                    Your review has been created.{" "}
                    <Link
                        to={`/reviews/${createdReviewId}/edit`}
                    >
                        Manage review and photos
                    </Link>
                </p>
            ) : (
                <ReviewForm
                    reviewType={reviewType}
                    onSubmit={handleSubmit}
                    submitting={submitting}
                />
            )}
        </section>
    );
}