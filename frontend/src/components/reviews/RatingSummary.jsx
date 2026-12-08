import StarRating from "./StarRating";

export default function RatingSummary({
    averageRating = 0,
    reviewCount = 0,
}) {
    const count = Number(reviewCount) || 0;

    const average = Math.min(
        5,
        Math.max(0, Number(averageRating) || 0)
    );

    if (!count) {
        return (
            <span className="no-ratings">
                No reviews yet
            </span>
        );
    }

    return (
        <div className="rating-summary">
            <StarRating
                value={average}
                size={16}
            />

            <strong>
                {average.toFixed(1)}
            </strong>

            <span className="review-count">
                ({count})
            </span>
        </div>
    );
}