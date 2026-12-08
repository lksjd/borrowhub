import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { itemsApi } from "../api/itemsApi";
import ItemForm from "../components/items/ItemForm";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

export default function CreateItem() {
    const navigate = useNavigate();

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [createdId, setCreatedId] = useState(null);

    async function handleSubmit(form, images) {
        setSubmitting(true);
        setError("");

        try {
            const { data } = await itemsApi.createItem(form);

            setCreatedId(data.id);

            for (let index = 0; index < images.length; index++) {
                await itemsApi.uploadImage(
                    data.id,
                    images[index],
                    index === 0
                );
            }

            navigate(`/items/${data.id}`);
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="form-card">
            <h1>List an item</h1>

            <ErrorMessage message={error} />

            {createdId ? (
                <p>
                    Your item has been created.{" "}
                    <Link to={`/items/${createdId}/edit`}>
                        Manage item and images
                    </Link>
                </p>
            ) : (
                <ItemForm
                    onSubmit={handleSubmit}
                    submitting={submitting}
                    submitLabel="Publish item"
                />
            )}
        </section>
    );
}