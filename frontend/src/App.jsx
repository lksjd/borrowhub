import {
    BrowserRouter,
    Routes,
    Route,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { FavoritesProvider } from "./context/FavoritesContext";

import Layout from "./components/layout/Layout";
import ProtectedRoute from "./routes/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";

import Items from "./pages/Items";
import ItemDetails from "./pages/ItemDetails";
import CreateItem from "./pages/CreateItem";
import EditItem from "./pages/EditItem";
import MyItems from "./pages/MyItems";

import Bookings from "./pages/Bookings";

import Favorites from "./pages/Favorites";
import MyReviews from "./pages/MyReviews";
import CreateReview from "./pages/CreateReview";
import EditReview from "./pages/EditReview";

import NotFound from "./pages/NotFound";

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <FavoritesProvider>
                    <Routes>
                        <Route element={<Layout />}>
                            <Route
                                index
                                element={<Home />}
                            />

                            <Route
                                path="login"
                                element={<Login />}
                            />

                            <Route
                                path="register"
                                element={<Register />}
                            />

                            <Route
                                path="items"
                                element={<Items />}
                            />

                            <Route
                                path="items/:id"
                                element={<ItemDetails />}
                            />

                            <Route
                                element={<ProtectedRoute />}
                            >
                                <Route
                                    path="profile"
                                    element={<Profile />}
                                />

                                <Route
                                    path="my-items"
                                    element={<MyItems />}
                                />

                                <Route
                                    path="items/create"
                                    element={<CreateItem />}
                                />

                                <Route
                                    path="items/:id/edit"
                                    element={<EditItem />}
                                />

                                <Route
                                    path="bookings"
                                    element={<Bookings />}
                                />

                                <Route
                                    path="favorites"
                                    element={<Favorites />}
                                />

                                <Route
                                    path="my-reviews"
                                    element={<MyReviews />}
                                />

                                <Route
                                    path="bookings/:bookingId/review"
                                    element={<CreateReview />}
                                />

                                <Route
                                    path="reviews/:id/edit"
                                    element={<EditReview />}
                                />
                            </Route>

                            <Route
                                path="*"
                                element={<NotFound />}
                            />
                        </Route>
                    </Routes>
                </FavoritesProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}