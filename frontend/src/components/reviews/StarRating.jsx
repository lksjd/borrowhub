import { useState } from "react";
import { Star } from "lucide-react";

import { MAX_RATING } from "../../utils/constants";

export default function StarRating({
    value = 0,
    onChange,
    size = 20,
    disabled = false,
}) {
    const [hovered, setHovered] = useState(0);

    const interactive = typeof onChange === "function";

    const rating = Math.min(
        MAX_RATING,
        Math.max(0, Number(value) || 0)
    );

    const displayedValue =
        interactive && hovered ? hovered : rating;

    return (
        <div
            className="star-rating"
            onMouseLeave={() => setHovered(0)}
            role={interactive ? "group" : "img"}
            aria-label={`Rating: ${rating} out of 5`}
        >
            {Array.from(
                { length: MAX_RATING },
                (_, index) => {
                    const star = index + 1;

                    const fill = Math.max(
                        0,
                        Math.min(
                            1,
                            displayedValue - index
                        )
                    );

                    const content = (
                        <span className="rating-star">
                            <Star size={size} />

                            <span
                                className="rating-star-fill"
                                style={{
                                    width: `${fill * 100}%`,
                                }}
                            >
                                <Star
                                    size={size}
                                    fill="currentColor"
                                />
                            </span>
                        </span>
                    );

                    if (!interactive) {
                        return (
                            <span key={star} aria-hidden="true">
                                {content}
                            </span>
                        );
                    }

                    return (
                        <button
                            key={star}
                            type="button"
                            className="star-button"
                            onMouseEnter={() =>
                                setHovered(star)
                            }
                            onClick={() => onChange(star)}
                            aria-label={`${star} out of 5 stars`}
                            aria-pressed={rating === star}
                            disabled={disabled}
                        >
                            {content}
                        </button>
                    );
                }
            )}
        </div>
    );
}