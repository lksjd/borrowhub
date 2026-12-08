import { Heart } from "lucide-react";

import useFavorites from "../../hooks/useFavorites";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { PackageOpen } from "lucide-react";

import useAuth from "../../hooks/useAuth";

export default function Navbar() {
  const { favorites } = useFavorites();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Server logout failed:", error);
    } finally {
      navigate("/login");
    }
  }

  return (
    <header className="navbar">
      <nav className="nav-container">
        <Link to="/" className="brand">
          <PackageOpen size={28} />
          BorrowHub
        </Link>

        <div className="nav-links">
          <NavLink to="/items">Explore</NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/my-items">My items</NavLink>

              <NavLink to="/bookings">Bookings</NavLink>

              <NavLink to="/profile">{user.first_name || "Profile"}</NavLink>

              <NavLink to="/favorites" className="favorites-nav-link">
                <Heart size={20} />
                Favorites
                {favorites.length > 0 && (
                  <span className="favorites-count">{favorites.length}</span>
                )}
              </NavLink>

              <NavLink to="/my-reviews">My reviews</NavLink>

              <Link className="button" to="/items/create">
                List an item
              </Link>

              <button className="secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>

              <Link className="button" to="/register">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
