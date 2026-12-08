import { useState } from "react";

import StarRating from "./StarRating";
import ErrorMessage from "../common/ErrorMessage";

import {
    REVIEW_TYPE,
    MIN_RATING,
    MAX_RATING,
    MAX_REVIEW_IMAGES,
    MAX_REVIEW_IMAGE_SIZE,
} from "../../utils/constants";

const RATING_LABELS = {
    1: "Very poor",
    2: "Poor",
    3: "Average",
    4: "Good",
    5: "Excellent",
};

export default function ReviewForm({
    initialData = {},
    reviewType,
    onSubmit,
    submitting = false,
    submitLabel = "Submit review",
}) {
    const [rating, setRating] = useState(
        initialData.rating ?? 0
    );

    const [comment, setComment] = useState(
        initialData.comment ?? ""
    );

    const [images, setImages] = useState([]);
    const [error, setError] = useState("");

    const existingImages =
        initialData.images?.length ?? 0;

    const remainingImages = Math.max(
        0,
        MAX_REVIEW_IMAGES - existingImages
    );

    const allowsImages =
        reviewType === REVIEW_TYPE.ITEM;

    function handleImages(event) {
        const files = Array.from(event.target.files);

        setError("");

        if (files.length > remainingImages) {
            setError(
                `You can upload up to ${remainingImages} more images.`
            );

            event.target.value = "";
            setImages([]);
            return;
        }

        const invalidImage = files.find(
            (file) =>
                !file.type.startsWith("image/") ||
                file.size > MAX_REVIEW_IMAGE_SIZE
        );

        if (invalidImage) {
            setError(
                "Each file must be an image no larger than 5 MiB."
            );

            event.target.value = "";
            setImages([]);
            return;
        }

        setImages(files);
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (
            rating < MIN_RATING ||
            rating > MAX_RATING ||
            !Number.isInteger(rating)
        ) {
            setError("Please select a rating from 1 to 5.");
            return;
        }

        setError("");

        onSubmit(
            {
                rating,
                comment: comment.trim(),
            },
            allowsImages ? images : []
        );
    }

    return (
        <form
            className="review-form"
            onSubmit={handleSubmit}
        >
            <ErrorMessage message={error} />

            <div className="rating-field">
                <strong>Your rating</strong>

                <StarRating
                    value={rating}
                    onChange={setRating}
                    size={36}
                    disabled={submitting}
                />

                <span className="rating-label">
                    {RATING_LABELS[rating] ??
                        "Select a rating"}
                </span>
            </div>

            <label>
                Your experience

                <textarea
                    value={comment}
                    onChange={(event) =>
                        setComment(event.target.value)
                    }
                    placeholder="Tell us about your experience..."
                    rows={6}
                    disabled={submitting}
                />
            </label>

            {allowsImages && remainingImages > 0 && (
                <label>
                    Add photos (optional)

                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImages}
                        disabled={submitting}
                    />

                    <small>
                        Maximum {remainingImages} additional
                        images, 5 MiB each.
                    </small>
                </label>
            )}

            {!!images.length && (
                <div className="selected-files">
                    {images.map((image, index) => (
                        <small key={index}>
                            {image.name}
                        </small>
                    ))}
                </div>
            )}

            <button
                type="submit"
                disabled={submitting || !rating}
            >
                {submitting
                    ? "Saving review..."
                    : submitLabel}
            </button>
        </form>
    );
}