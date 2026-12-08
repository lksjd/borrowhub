import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import useAuth from "../hooks/useAuth";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

const fields = [
    {
        name: "first_name",
        label: "First name",
        type: "text",
    },
    {
        name: "last_name",
        label: "Last name",
        type: "text",
    },
    {
        name: "email",
        label: "Email",
        type: "email",
    },
    {
        name: "password",
        label: "Password",
        type: "password",
    },
    {
        name: "password_confirm",
        label: "Confirm password",
        type: "password",
    },
];

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        password_confirm: "",
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (form.password !== form.password_confirm) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);

        try {
            await register(form);
            navigate("/profile", { replace: true });
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="auth-card">
            <h1>Create an account</h1>

            <ErrorMessage message={error} />

            <form onSubmit={handleSubmit}>
                {fields.map((field) => (
                    <label key={field.name}>
                        {field.label}

                        <input
                            type={field.type}
                            name={field.name}
                            value={form[field.name]}
                            onChange={(event) =>
                                setForm((previous) => ({
                                    ...previous,
                                    [field.name]:
                                        event.target.value,
                                }))
                            }
                            required
                        />
                    </label>
                ))}

                <button disabled={submitting}>
                    {submitting
                        ? "Creating account..."
                        : "Create account"}
                </button>
            </form>

            <p>
                Already registered?{" "}
                <Link to="/login">Sign in</Link>
            </p>
        </section>
    );
}