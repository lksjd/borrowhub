import { Link } from "react-router-dom";

import UserReputation from "../reviews/UserReputation";

import { BOOKING_STATUS } from "../../utils/constants";
import { getTodayDate, isDateWithinRange } from "../../utils/dates";

export default function BookingCard({ booking, user, onAction, busy }) {
  const item = booking.item;

  const itemId = item?.id ?? item;

  const ownerId =
    item?.owner?.id ?? item?.owner ?? booking.owner?.id ?? booking.owner;

  const borrowerId = booking.borrower?.id ?? booking.borrower;

  const isOwner = ownerId != null && String(ownerId) === String(user.id);

  const isBorrower =
    borrowerId != null && String(borrowerId) === String(user.id);

  const borrowerName =
    booking.borrower?.full_name ||
    [booking.borrower?.first_name, booking.borrower?.last_name]
      .filter(Boolean)
      .join(" ") || "BorrowHub member";

  const status = booking.status;

  const today = getTodayDate();

  const isWithinReservationPeriod = isDateWithinRange(
    today,
    booking.start_date,
    booking.end_date,
  );

  const canBorrow =
    isOwner && status === BOOKING_STATUS.APPROVED && isWithinReservationPeriod;

  const isBeforeReservation = today < booking.start_date;

  const isAfterReservation = today > booking.end_date;

  return (
    <article className="booking-card">
      <div className="section-header">
        <Link to={`/items/${itemId}`}>
          <h3>{item?.title ?? booking.item_title ?? `Item #${itemId}`}</h3>
        </Link>

        <span className={`status ${status}`}>{status}</span>
      </div>

      <p>
        {booking.start_date} — {booking.end_date}
      </p>

      <p>{isBorrower ? "Borrowing" : isOwner ? "Lending" : "Booking"}</p>

      {isOwner && (
        <>
          <p><strong>Borrower:</strong> {borrowerName}</p>
          {status === BOOKING_STATUS.PENDING && borrowerId != null && (
            <UserReputation key={borrowerId} userId={borrowerId} borrowerOnly />
          )}
        </>
      )}

      {booking.message && <p>{booking.message}</p>}

      <div className="actions">
        {isOwner && status === BOOKING_STATUS.PENDING && (
          <>
            <button
              disabled={busy}
              onClick={() => onAction(booking.id, "approve")}
            >
              Approve
            </button>

            <button
              className="danger"
              disabled={busy}
              onClick={() => onAction(booking.id, "reject")}
            >
              Reject
            </button>
          </>
        )}

        {(isBorrower || isOwner) &&
          [BOOKING_STATUS.PENDING, BOOKING_STATUS.APPROVED].includes(
            status,
          ) && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => onAction(booking.id, "cancel")}
            >
              Cancel
            </button>
          )}

        {isOwner && status === BOOKING_STATUS.APPROVED && (
          <button
            disabled={busy || !canBorrow}
            onClick={() => onAction(booking.id, "borrow")}
          >
            Mark as borrowed
          </button>
        )}

        {isOwner && status === BOOKING_STATUS.BORROWED && (
          <button
            disabled={busy}
            onClick={() => onAction(booking.id, "complete")}
          >
            Mark as returned
          </button>
        )}
        {status === BOOKING_STATUS.COMPLETED && (isOwner || isBorrower) && (
          <Link
            className="button secondary"
            to={`/bookings/${booking.id}/review`}
          >
            {isBorrower ? "Rate item" : "Review borrower"}
          </Link>
        )}
      </div>

      {isOwner &&
        status === BOOKING_STATUS.APPROVED &&
        !isWithinReservationPeriod && (
          <p className="booking-hint">
            {isBeforeReservation &&
              `Handover is available from ${booking.start_date}.`}

            {isAfterReservation && "The reservation period has ended."}
          </p>
        )}
    </article>
  );
}