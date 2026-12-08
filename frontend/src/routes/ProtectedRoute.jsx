import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";
import Loading from "../components/common/Loading";

export default function ProtectedRoute() {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <Loading />;
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    return <Outlet />;
}