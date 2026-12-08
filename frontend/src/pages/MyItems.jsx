import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { itemsApi } from "../api/itemsApi";
import ItemCard from "../components/items/ItemCard";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";
import ConfirmModal from "../components/common/ConfirmModal";


export default function MyItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  useEffect(() => {
    setLoading(true);

    itemsApi
      .getMyItems({ page })
      .then(({ data }) => {
        setItems(data.results ?? data);
        setHasNext(Boolean(data.next));
      })
      .catch((error) => setError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page]);

  async function handleDelete() {
    if (!itemToDelete) {
      return;
    }

    const id = itemToDelete.id;

    setError("");
    setBusyId(id);

    try {
      await itemsApi.deleteItem(id);

      setItems((previous) => previous.filter((item) => item.id !== id));
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusyId(null);
      setItemToDelete(null);
    }
  }

  async function handleArchive(id) {
    setError("");
    setBusyId(id);

    try {
      await itemsApi.updateItem(id, {
        status: "archived",
      });

      setItems((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, status: "archived" } : item,
        ),
      );
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <section>
      <div className="section-header">
        <h1>My items</h1>

        <Link className="button" to="/items/create">
          Add item
        </Link>
      </div>

      <ErrorMessage message={error} />

      <div className="items-grid">
        {items.map((item) => (
          <article key={item.id}>
            <ItemCard item={item} />

            <div className="actions">
              <Link className="button secondary" to={`/items/${item.id}/edit`}>
                Edit
              </Link>

              {item.status !== "archived" && (
                <button
                  className="secondary"
                  disabled={busyId === item.id}
                  onClick={() => handleArchive(item.id)}
                >
                  Archive
                </button>
              )}

              <button
                className="danger"
                disabled={busyId !== null}
                onClick={() => setItemToDelete(item)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      {!items.length && <p>You have no items on this page.</p>}

      <div className="pagination">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>

        <span>Page {page}</span>

        <button disabled={!hasNext} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>

      {itemToDelete && (
        <ConfirmModal
          title="Delete item?"
          message={`Are you sure you want to delete "${itemToDelete.title}"? This action cannot be undone.`}
          confirmText="Delete item"
          onConfirm={handleDelete}
          onCancel={() => setItemToDelete(null)}
          loading={busyId === itemToDelete.id}
        />
      )}
    </section>
  );
}
