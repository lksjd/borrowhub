import { useEffect, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    CalendarDays,
} from "lucide-react";

import { itemsApi } from "../../api/itemsApi";
import {
    formatDate,
    getTodayDate,
    isDateWithinRange,
} from "../../utils/dates";

import { getErrorMessage } from "../../utils/errors";
import ErrorMessage from "../common/ErrorMessage";

const WEEKDAYS = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
];

export default function AvailabilityCalendar({ itemId }) {
    const [currentMonth, setCurrentMonth] = useState(() => {
        const now = new Date();

        return new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );
    });

    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        setLoading(true);
        setError("");
        setReservations([]);

        itemsApi.getReservations(itemId)
            .then(({ data }) => {
                if (active) {
                    setReservations(data);
                }
            })
            .catch((error) => {
                if (active) {
                    setError(getErrorMessage(error));
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [itemId]);

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const today = getTodayDate();

    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);

    const daysInMonth = monthEnd.getDate();

    const firstWeekday =
        (monthStart.getDay() + 6) % 7;

    const monthLabel = currentMonth.toLocaleDateString(
        "en-GB",
        {
            month: "long",
            year: "numeric",
        }
    );

    const visibleReservations = reservations.filter(
        (reservation) =>
            reservation.start_date <= formatDate(monthEnd) &&
            reservation.end_date >= formatDate(monthStart)
    );

    function changeMonth(amount) {
        setCurrentMonth((previous) =>
            new Date(
                previous.getFullYear(),
                previous.getMonth() + amount,
                1
            )
        );
    }

    function isReserved(date) {
        return reservations.some((reservation) =>
            isDateWithinRange(
                date,
                reservation.start_date,
                reservation.end_date
            )
        );
    }

    function getDayStatus(date) {
        if (date < today) {
            return "past";
        }

        if (isReserved(date)) {
            return "reserved";
        }

        return "available";
    }

    const calendarDays = Array.from(
        { length: daysInMonth },
        (_, index) => {
            const day = index + 1;

            const date = formatDate(
                new Date(year, month, day)
            );

            return {
                day,
                date,
                status: getDayStatus(date),
            };
        }
    );

    return (
        <section className="availability-calendar">
            <h2>Availability calendar</h2>

            <ErrorMessage message={error} />

            {loading ? (
                <p>Loading availability...</p>
            ) : error ? (
                <p>Availability could not be loaded.</p>
            ) : (
                <>
                    <div className="calendar-header">
                        <button
                            type="button"
                            className="secondary"
                            aria-label="Previous month"
                            onClick={() => changeMonth(-1)}
                            disabled={
                                formatDate(monthStart) <=
                                `${today.slice(0, 7)}-01`
                            }
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <h3>{monthLabel}</h3>

                        <button
                            type="button"
                            className="secondary"
                            aria-label="Next month"
                            onClick={() => changeMonth(1)}
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>

                    <div className="calendar-grid">
                        {WEEKDAYS.map((weekday) => (
                            <span
                                key={weekday}
                                className="calendar-weekday"
                            >
                                {weekday}
                            </span>
                        ))}

                        {Array.from(
                            { length: firstWeekday },
                            (_, index) => (
                                <span key={`empty-${index}`} />
                            )
                        )}

                        {calendarDays.map(
                            ({ day, date, status }) => (
                                <span
                                    key={date}
                                    className={
                                        `calendar-day ${status}` +
                                        (date === today
                                            ? " today"
                                            : "")
                                    }
                                    title={`${date}: ${status}`}
                                    aria-label={`${date}: ${status}`}
                                >
                                    {day}
                                </span>
                            )
                        )}
                    </div>

                    <div className="calendar-legend">
                        <span>
                            <i className="legend-available" />
                            Available
                        </span>

                        <span>
                            <i className="legend-reserved" />
                            Booked
                        </span>

                        <span>
                            <i className="legend-past" />
                            Past
                        </span>
                    </div>

                    <div className="reserved-periods">
                        <h3>Reserved periods</h3>

                        {visibleReservations.length === 0 ? (
                            <p>
                                No reservations for this month.
                            </p>
                        ) : (
                            visibleReservations.map(
                                (reservation) => (
                                    <div
                                        className="reserved-period"
                                        key={
                                            `${reservation.start_date}-` +
                                            reservation.end_date
                                        }
                                    >
                                        <CalendarDays size={16} />

                                        <span>
                                            {reservation.start_date}
                                            {" — "}
                                            {reservation.end_date}
                                        </span>
                                    </div>
                                )
                            )
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
