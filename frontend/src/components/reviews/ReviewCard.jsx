import { Link } from "react-router-dom";
import { UserCircle } from "lucide-react";

import StarRating from "./StarRating";
import useAuth from "../../hooks/useAuth";

export default function ReviewCard({
    review,
    onDelete,
    deleting = false,
}) {
    const { user } = useAuth();

    const author = review.author;

    const authorId = author?.id ?? author;

    const isAuthor =
        user &&
        authorId != null &&
        String(user.id) === String(authorId);

    const authorName =
        author?.full_name ||
        [author?.first_name, author?.last_name]
            .filter(Boolean)
            .join(" ") ||
        review.author_name ||
        "BorrowHub member";

    return (
        <article className="review-card">
            <div className="review-header">
                <div className="review-author">
                    {author?.avatar ? (
                        <img
                            className="review-avatar"
                            src={author.avatar}
                            alt=""
                        />
                    ) : (
                        <UserCircle size={42} />
                    )}

                    <div>
                        <strong>{authorName}</strong>

                        <small className="review-date">
                            {new Date(
                                review.created_at
                            ).toLocaleDateString()}
                        </small>
                    </div>
                </div>

                <StarRating value={review.rating} />
            </div>

            {review.comment && (
                <p className="review-comment">
                    {review.comment}
                </p>
            )}

            {!!review.images?.length && (
                <div className="review-images">
                    {review.images.map((image) => (
                        <a
                            key={image.id}
                            href={image.image}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <img
                                src={image.image}
                                alt="Review attachment"
                                loading="lazy"
                            />
                        </a>
                    ))}
                </div>
            )}

            {isAuthor && (
                <div className="actions">
                    <Link
                        className="button secondary"
                        to={`/reviews/${review.id}/edit`}
                    >
                        Edit review
                    </Link>

                    {onDelete && (
                        <button
                            type="button"
                            className="danger"
                            disabled={deleting}
                            onClick={() =>
                                onDelete(review.id)
                            }
                        >
                            {deleting
                                ? "Deleting..."
                                : "Delete"}
                        </button>
                    )}
                </div>
            )}
        </article>
    );
}