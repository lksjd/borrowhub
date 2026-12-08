import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { itemsApi } from "../api/itemsApi";
import ItemForm from "../components/items/ItemForm";
import Loading from "../components/common/Loading";
import ConfirmModal from "../components/common/ConfirmModal";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

export default function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [imageToDelete, setImageToDelete] = useState(null);

  useEffect(() => {
    itemsApi
      .getItem(id)
      .then(({ data }) => setItem(data))
      .catch((error) => setError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(form, images, onImageUploaded) {
    setSubmitting(true);
    setError("");

    try {
      await itemsApi.updateItem(id, form);

      for (const image of images) {
        await itemsApi.uploadImage(id, image);

        onImageUploaded(image);
      }

      navigate(`/items/${id}`);
    } catch (error) {
      setError(getErrorMessage(error));

      try {
        const { data } = await itemsApi.getItem(id);
        setItem(data);
      } catch {
        // Preserve the original error.
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteImage() {
    setSubmitting(true);
    setError("");

    try {
      await itemsApi.deleteImage(id, imageToDelete);

      const { data } = await itemsApi.getItem(id);
      setItem(data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
      setImageToDelete(null);
    }
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <section className="form-card">
      <h1>Edit item</h1>

      <ErrorMessage message={error} />

      {!!item?.images?.length && (
        <div className="editable-review-images">
          {item.images.map((image) => (
            <div key={image.id}>
              <img src={image.image} alt="Item attachment" />

              <button
                type="button"
                className="danger"
                disabled={submitting}
                onClick={() => setImageToDelete(image.id)}
              >
                Delete photo
              </button>
            </div>
          ))}
        </div>
      )}

      {item && (
        <ItemForm
          initialData={item}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Save changes"
        />
      )}

      {imageToDelete !== null && (
        <ConfirmModal
          title="Delete photo"
          message="Are you sure you want to delete this photo? This action cannot be undone."
          confirmText="Delete photo"
          onConfirm={handleDeleteImage}
          onCancel={() => setImageToDelete(null)}
          loading={submitting}
        />
      )}
    </section>
  );
}
