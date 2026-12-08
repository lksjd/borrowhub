import { useCallback, useEffect, useState } from "react";

import { bookingsApi } from "../api/bookingsApi";
import useAuth from "../hooks/useAuth";
import BookingCard from "../components/bookings/BookingCard";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

const bookingActions = {
    approve: bookingsApi.approveBooking,
    reject: bookingsApi.rejectBooking,
    cancel: bookingsApi.cancelBooking,
    borrow: bookingsApi.borrowItem,
    complete: bookingsApi.completeBooking,
};

export default function Bookings() {
    const { user } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);

    const loadBookings = useCallback(async () => {
        const { data } = await bookingsApi.getBookings({
            page,
        });

        setBookings(data.results ?? data);
        setHasNext(Boolean(data.next));
    }, [page]);

    useEffect(() => {
        setLoading(true);

        loadBookings()
            .catch((error) =>
                setError(getErrorMessage(error))
            )
            .finally(() => setLoading(false));
    }, [loadBookings]);

    async function handleAction(id, action) {
        const request = bookingActions[action];

        if (!request) {
            return;
        }

        setBusyId(id);
        setError("");

        try {
            await request(id);
            await loadBookings();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusyId(null);
        }
    }

    if (loading) {
        return <Loading />;
    }

    return (
        <section>
            <h1>My bookings</h1>

            <p>
                Manage your borrowing and lending requests.
            </p>

            <ErrorMessage message={error} />

            <div className="bookings-list">
                {bookings.map((booking) => (
                    <BookingCard
                        key={booking.id}
                        booking={booking}
                        user={user}
                        onAction={handleAction}
                        busy={busyId === booking.id}
                    />
                ))}
            </div>

            {!bookings.length && (
                <p>No bookings found.</p>
            )}

            <div className="pagination">
                <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                >
                    Previous
                </button>

                <span>Page {page}</span>

                <button
                    disabled={!hasNext}
                    onClick={() => setPage(page + 1)}
                >
                    Next
                </button>
            </div>
        </section>
    );
}