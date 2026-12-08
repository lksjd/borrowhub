import { Link } from "react-router-dom";
import { MapPin, Package } from "lucide-react";

import FavoriteButton from "../favorites/FavoriteButton";
import RatingSummary from "../reviews/RatingSummary";

export default function ItemCard({ item }) {
    const imageUrl = item.primary_image;

    const ownerId = item.owner?.id ?? item.owner;

    return (
        <article className="item-card">
            <div className="item-card-media">
                <Link
                    to={`/items/${item.id}`}
                    className="item-image"
                >
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={item.title}
                            loading="lazy"
                        />
                    ) : (
                        <Package size={48} />
                    )}
                </Link>

                <div className="item-card-favorite">
                    <FavoriteButton
                        itemId={item.id}
                        ownerId={ownerId}
                    />
                </div>
            </div>

            <Link
                to={`/items/${item.id}`}
                className="item-content"
            >
                <span className="status">
                    {item.status}
                </span>

                <h3>{item.title}</h3>

                <RatingSummary
                    averageRating={item.average_rating}
                    reviewCount={item.review_count}
                />

                <p>{item.description}</p>

                <div className="item-location">
                    <MapPin size={16} />

                    {item.city}
                </div>

                <small>
                    Condition:{" "}
                    {item.condition?.replaceAll("_", " ")}
                </small>
            </Link>
        </article>
    );
}