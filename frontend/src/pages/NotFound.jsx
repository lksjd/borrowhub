import { Link } from "react-router-dom";

export default function NotFound() {
    return (
        <section className="auth-card">
            <h1>404</h1>

            <h2>Page not found</h2>

            <p>
                The page you are looking for does not exist.
            </p>

            <Link className="button" to="/">
                Back to home
            </Link>
        </section>
    );
}