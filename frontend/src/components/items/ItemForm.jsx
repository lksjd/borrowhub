import { useEffect, useState } from "react";

import { itemsApi } from "../../api/itemsApi";
import ErrorMessage from "../common/ErrorMessage";
import { getErrorMessage } from "../../utils/errors";

const CONDITIONS = [
  ["new", "New"],
  ["like_new", "Like new"],
  ["good", "Good"],
  ["fair", "Fair"],
];

const STATUSES = [
  ["active", "Active"],
  ["inactive", "Inactive"],
  ["archived", "Archived"],
];

export default function ItemForm({
  initialData = {},
  onSubmit,
  submitting,
  submitLabel = "Save item",
}) {
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: initialData.title ?? "",
    description: initialData.description ?? "",
    category: initialData.category?.id ?? initialData.category ?? "",
    condition: initialData.condition ?? "good",
    status: initialData.status ?? "active",
    city: initialData.city ?? "",
  });

  useEffect(() => {
    itemsApi
      .getCategories()
      .then(({ data }) => setCategories(data.results ?? data))
      .catch((error) => setError(getErrorMessage(error)));
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleImageUploaded(image) {
    setImages((previous) => previous.filter((file) => file !== image));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const existingImages = initialData.images?.length ?? 0;

    if (images.length + existingImages > 5) {
      setError("A maximum of 5 images is allowed.");
      return;
    }

    setError("");

    onSubmit(form, images, handleImageUploaded);
  }

  return (
    <form onSubmit={handleSubmit}>
      <ErrorMessage message={error} />

      <label>
        Title
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Description
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={5}
          required
        />
      </label>

      <label>
        Category
        <select
          name="category"
          value={form.category}
          onChange={handleChange}
          required
        >
          <option value="">Select a category</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Condition
        <select name="condition" value={form.condition} onChange={handleChange}>
          {CONDITIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Status
        <select name="status" value={form.status} onChange={handleChange}>
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label>
        City
        <input name="city" value={form.city} onChange={handleChange} required />
      </label>

      <label>
        Item images
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={submitting}
          onChange={(event) => {
            setImages(Array.from(event.target.files));
            event.target.value = "";
          }}
        />
      </label>

      {images.map((image, index) => (
        <div key={index}>{image.name}</div>
      ))}

      <button disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
