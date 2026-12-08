import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { itemsApi } from "../../api/itemsApi";
import { bookingsApi } from "../../api/bookingsApi";
import ErrorMessage from "../common/ErrorMessage";
import { getErrorMessage } from "../../utils/errors";

export default function BookingForm({ itemId }) {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        start_date: "",
        end_date: "",
        message: "",
    });

    const [availability, setAvailability] = useState(null);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        if (name !== "message") {
            setAvailability(null);
        }
    }

    async function checkAvailability() {
        setError("");
        setAvailability(null);
        setSubmitting(true);

        try {
            const { data } =
                await itemsApi.checkAvailability(itemId, {
                    start_date: form.start_date,
                    end_date: form.end_date,
                });

            setAvailability(data);
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSubmitting(true);

        try {
            await bookingsApi.createBooking({
                item: itemId,
                ...form,
            });

            navigate("/bookings");
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="booking-form">
            <h2>Request to borrow</h2>

            <ErrorMessage message={error} />

            <form onSubmit={handleSubmit}>
                <label>
                    Start date
                    <input
                        type="date"
                        name="start_date"
                        value={form.start_date}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                    />
                </label>

                <label>
                    End date
                    <input
                        type="date"
                        name="end_date"
                        min={form.start_date}
                        value={form.end_date}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                    />
                </label>

                <label>
                    Message to the owner
                    <textarea
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        rows={3}
                    />
                </label>

                <button
                    type="button"
                    className="secondary"
                    onClick={checkAvailability}
                    disabled={
                        submitting ||
                        !form.start_date ||
                        !form.end_date
                    }
                >
                    Check availability
                </button>

                {availability && (
                    <p
                        className={
                            availability.is_available
                                ? "success-message"
                                : "error-message"
                        }
                    >
                        {availability.is_available
                            ? "Available for these dates."
                            : "Unavailable for these dates."}
                    </p>
                )}

                <button
                    disabled={
                        submitting ||
                        !availability?.is_available
                    }
                >
                    Request booking
                </button>
            </form>
        </div>
    );
}