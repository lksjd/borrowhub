import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useFavorites from "../../hooks/useFavorites";
import { getErrorMessage } from "../../utils/errors";

export default function FavoriteButton({
    itemId,
    ownerId,
}) {
    const navigate = useNavigate();
    const location = useLocation();

    const { user, isAuthenticated } = useAuth();

    const {
        isFavorite,
        toggleFavorite,
        pendingIds,
        loading,
        error: loadError,
    } = useFavorites();

    const [error, setError] = useState("");

    const favorite = isFavorite(itemId);

    const pending = pendingIds.has(String(itemId));

    const isOwner =
        user &&
        ownerId != null &&
        String(user.id) === String(ownerId);

    if (isOwner) {
        return null;
    }

    async function handleClick() {
        if (!isAuthenticated) {
            navigate("/login", {
                state: { from: location },
            });

            return;
        }

        setError("");

        try {
            await toggleFavorite(itemId);
        } catch (error) {
            setError(getErrorMessage(error));
        }
    }

    const label = favorite
        ? "Remove from favorites"
        : "Add to favorites";

    return (
        <div className="favorite-control">
            <button
                type="button"
                className={`favorite-button ${
                    favorite ? "favorited" : ""
                }`}
                onClick={handleClick}
                disabled={
                    pending ||
                    (isAuthenticated &&
                        (loading || Boolean(loadError)))
                }
                aria-label={label}
                aria-pressed={favorite}
                title={label}
            >
                <Heart
                    size={22}
                    fill={favorite ? "currentColor" : "none"}
                />
            </button>

            {error && (
                <small className="favorite-error" role="alert">
                    {error}
                </small>
            )}
        </div>
    );
}