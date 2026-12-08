import { useEffect, useRef } from "react";


export default function ConfirmModal({
    title,
    message,
    confirmText = "Confirm",
    onConfirm,
    onCancel,
    loading = false,
}) {
    const dialogRef = useRef(null);

    useEffect(() => {
        dialogRef.current.showModal();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="confirm-modal"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onCancel={(event) => {
                event.preventDefault();

                if (!loading) {
                    onCancel();
                }
            }}
        >

            <h2 id="confirm-title">{title}</h2>

            <p id="confirm-message">{message}</p>

            <div className="confirm-modal-actions">
                <button
                    className="secondary"
                    onClick={onCancel}
                    disabled={loading}
                    autoFocus
                >
                    Cancel
                </button>

                <button
                    className="danger"
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading ? "Please wait..." : confirmText}
                </button>
            </div>
        </dialog>
    );
}