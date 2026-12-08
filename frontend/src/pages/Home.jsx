import { Link } from "react-router-dom";

import {
    Search,
    CalendarDays,
    Handshake,
} from "lucide-react";

export default function Home() {
    return (
        <>
            <section className="hero">
                <span className="eyebrow">
                    YOUR COMMUNITY MARKETPLACE
                </span>

                <h1>
                    Borrow more.
                    <br />
                    Buy less.
                </h1>

                <p>
                    Discover useful items in your community.
                    Share what you own and borrow what you need.
                </p>

                <div className="actions">
                    <Link
                        className="button"
                        to="/items"
                    >
                        Explore items
                    </Link>

                    <Link
                        className="button secondary"
                        to="/items/create"
                    >
                        List an item
                    </Link>
                </div>
            </section>

            <section className="how-it-works">
                <h2>How BorrowHub works</h2>

                <div className="features-grid">
                    <article className="feature-card">
                        <Search size={32} />

                        <h3>Find an item</h3>

                        <p>
                            Explore items shared by people
                            in your community.
                        </p>
                    </article>

                    <article className="feature-card">
                        <CalendarDays size={32} />

                        <h3>Request a booking</h3>

                        <p>
                            Choose your dates and send a
                            request to the owner.
                        </p>
                    </article>

                    <article className="feature-card">
                        <Handshake size={32} />

                        <h3>Borrow and return</h3>

                        <p>
                            Collect the item and return it
                            when your booking ends.
                        </p>
                    </article>
                </div>
            </section>
        </>
    );
}