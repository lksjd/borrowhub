import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Package } from "lucide-react";
import AvailabilityCalendar from "../components/items/AvailabilityCalendar.jsx";

import { itemsApi } from "../api/itemsApi";
import useAuth from "../hooks/useAuth";
import BookingForm from "../components/bookings/BookingForm";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

import FavoriteButton from "../components/favorites/FavoriteButton";

import RatingSummary from "../components/reviews/RatingSummary";

import ReviewList from "../components/reviews/ReviewList";

import UserReputation from "../components/reviews/UserReputation";

export default function ItemDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [item, setItem] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refreshItem() {
    const { data } = await itemsApi.getItem(id);

    setItem(data);
  }

  useEffect(() => {
    setLoading(true);
    setError("");

    itemsApi
      .getItem(id)
      .then(({ data }) => {
        setItem(data);

        const primaryImage =
          data.images?.find((image) => image.is_primary) ?? data.images?.[0];

        setSelectedImage(primaryImage?.image);
      })
      .catch((error) => setError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <Loading />;
  }

  if (!item) {
    return <ErrorMessage message={error} />;
  }

  const ownerId = item.owner?.id ?? item.owner;

  const isOwner = user && String(ownerId) === String(user.id);

  return (
    <section className="item-details">
      <div>
        <div className="main-image">
          {selectedImage ? (
            <img src={selectedImage} alt={item.title} />
          ) : (
            <Package size={80} />
          )}
        </div>

        <div className="thumbnails">
          {item.images?.map((image) => (
            <button
              key={image.id}
              className="thumbnail"
              onClick={() => setSelectedImage(image.image)}
            >
              <img src={image.image} alt={item.title} />
            </button>
          ))}
        </div>

        <div className="section-header">
          <h1>{item.title}</h1>

          <FavoriteButton itemId={item.id} ownerId={ownerId} />
        </div>

        <RatingSummary
          averageRating={item.average_rating}
          reviewCount={item.review_count}
        />

        <span className="status">{item.status}</span>

        <p>Description: {item.description}</p>

        <p>City: {item.city}</p>
        <p>Condition: {item.condition}</p>

        {item.owner?.first_name && (
          <p>
            Listed by {item.owner.first_name} {item.owner.last_name}
          </p>
        )}

        <ReviewList
          key={item.id}
          itemId={item.id}
          onReviewChange={refreshItem}
        />
      </div>

      <aside className="item-sidebar">
        <AvailabilityCalendar key={item.id} itemId={item.id} />

        {isOwner ? (
          <Link className="button" to={`/items/${id}/edit`}>
            Edit item
          </Link>
        ) : !isAuthenticated ? (
          <Link className="button" to="/login">
            Sign in to borrow
          </Link>
        ) : item.status === "active" ? (
          <BookingForm itemId={item.id} />
        ) : (
          <p>This item is not currently available.</p>
        )}
        {ownerId != null && <UserReputation userId={ownerId} />}
      </aside>
    </section>
  );
}
