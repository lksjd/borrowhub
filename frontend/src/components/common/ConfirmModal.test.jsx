import {
    describe,
    it,
    expect,
    vi,
    beforeAll,
    afterAll,
} from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ConfirmModal from "./ConfirmModal";


const originalShowModal =
    HTMLDialogElement.prototype.showModal;


beforeAll(() => {
    // Support dialog in the simulated browser.
    HTMLDialogElement.prototype.showModal =
        function () {
            this.setAttribute("open", "");
        };
});

afterAll(() => {
    HTMLDialogElement.prototype.showModal =
        originalShowModal;
});


function renderModal(props = {}) {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
        <ConfirmModal
            title="Delete photo"
            message="Are you sure?"
            confirmText="Delete photo"
            onConfirm={onConfirm}
            onCancel={onCancel}
            {...props}
        />
    );

    return { onConfirm, onCancel };
}


describe("ConfirmModal", () => {

    it("calls onConfirm when confirmation is clicked", async () => {
        const user = userEvent.setup();

        const { onConfirm } = renderModal();

        await user.click(
            screen.getByRole("button", {
                name: "Delete photo",
            })
        );

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("calls onCancel when cancellation is clicked", async () => {
        const user = userEvent.setup();

        const { onCancel, onConfirm } = renderModal();

        await user.click(
            screen.getByRole("button", {
                name: "Cancel",
            })
        );

        expect(onCancel).toHaveBeenCalledTimes(1);

        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("disables both buttons while loading", () => {
        renderModal({
            loading: true,
        });

        expect(
            screen.getByRole("button", {
                name: "Cancel",
            })
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "Please wait...",
            })
        ).toBeDisabled();
    });
});