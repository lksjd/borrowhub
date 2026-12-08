import { useEffect, useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";
import { reviewsApi } from "../api/reviewsApi";

import ReviewForm from "../components/reviews/ReviewForm";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";

import { getErrorMessage } from "../utils/errors";

export default function EditReview() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [review, setReview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        reviewsApi.getReview(id)
            .then(({ data }) => setReview(data))
            .catch((error) =>
                setError(getErrorMessage(error))
            )
            .finally(() => setLoading(false));
    }, [id]);

    async function handleSubmit(form, images) {
        setSubmitting(true);
        setError("");

        try {
            await reviewsApi.updateReview(id, form);

            for (const image of images) {
                await reviewsApi.uploadImage(id, image);
            }

            navigate("/my-reviews");
        } catch (error) {
            setError(getErrorMessage(error));

            try {
                const { data } =
                    await reviewsApi.getReview(id);

                setReview(data);
            } catch {
                // Preserve the original error.
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeleteImage(imageId) {
        if (!window.confirm("Remove this photo?")) {
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            await reviewsApi.deleteImage(id, imageId);

            setReview((previous) => ({
                ...previous,
                images: previous.images.filter(
                    (image) => image.id !== imageId
                ),
            }));
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <Loading />;
    }

    if (!review) {
        return <ErrorMessage message={error} />;
    }

    const authorId =
        review.author?.id ?? review.author;

    if (String(authorId) !== String(user.id)) {
        return (
            <ErrorMessage
                message="You cannot edit this review."
            />
        );
    }

    return (
        <section className="form-card">
            <h1>Edit review</h1>

            <ErrorMessage message={error} />

            {!!review.images?.length && (
                <div className="editable-review-images">
                    {review.images.map((image) => (
                        <div key={image.id}>
                            <img
                                src={image.image}
                                alt="Review attachment"
                            />

                            <button
                                type="button"
                                className="danger"
                                disabled={submitting}
                                onClick={() =>
                                    handleDeleteImage(image.id)
                                }
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <ReviewForm
                key={`${review.id}-${review.images?.length ?? 0}`}
                initialData={review}
                reviewType={review.review_type}
                onSubmit={handleSubmit}
                submitting={submitting}
                submitLabel="Save changes"
            />
        </section>
    );
}