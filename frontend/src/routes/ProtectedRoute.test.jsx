import {
    describe,
    it,
    expect,
    vi,
} from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import {
    MemoryRouter,
    Routes,
    Route,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import useAuth from "../hooks/useAuth";


vi.mock("../hooks/useAuth", () => ({
    default: vi.fn(),
}));

vi.mock("../components/common/Loading", () => ({
    default: () => <div>Loading...</div>,
}));


function renderProtectedRoute() {
    return render(
        <MemoryRouter initialEntries={["/profile"]}>
            <Routes>
                <Route element={<ProtectedRoute />}>
                    <Route
                        path="/profile"
                        element={<div>My profile</div>}
                    />
                </Route>

                <Route
                    path="/login"
                    element={<div>Login page</div>}
                />
            </Routes>
        </MemoryRouter>
    );
}


describe("ProtectedRoute", () => {
    it("allows authenticated users to access protected pages", () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            loading: false,
        });

        renderProtectedRoute();

        expect(screen.getByText("My profile"))
            .toBeInTheDocument();
    });

    it("redirects unauthenticated users to login", () => {
        useAuth.mockReturnValue({
            isAuthenticated: false,
            loading: false,
        });

        renderProtectedRoute();

        expect(screen.getByText("Login page"))
            .toBeInTheDocument();

        expect(screen.queryByText("My profile"))
            .not.toBeInTheDocument();
    });

});