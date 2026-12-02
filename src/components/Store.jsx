import { useState } from "react";
import {
  Search,
  Pencil,
  Trash2,
  Store as StoreIcon,
  Check,
} from "lucide-react";
import PageHeading from "./PageHeading";
import Modal from "./Modal";
import EmptyState from "./EmptyState";
import { storeDeletionReason } from "../utils/stores";

export default function Store({
  workspace,
  onSave,
  onDelete,
  onSelect,
  onReload,
  busy = false,
}) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const unavailable = busy || saving || Boolean(deletingId);
  const stores = workspace.stores.filter((store) =>
    `${store.name} ${store.address} ${store.email}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  function openForm(store = {}) {
    setEditing(store);
    setError("");
  }

  async function save(event) {
    event.preventDefault();
    if (unavailable) return;
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    if (!name) return setError("Enter a store name.");
    if (
      workspace.stores.some(
        (store) =>
          store.id !== editing.id &&
          store.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      return setError("A store with this name already exists.");
    }
    setSaving(true);
    setError("");
    try {
      await onSave(editing.id, {
        name,
        address: form.get("address").trim(),
        phone: form.get("phone").trim(),
        email: form.get("email").trim(),
      });
      setEditing(null);
    } catch (failure) {
      setError(
        failure.message || "Unable to save the store. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (unavailable) return;
    setDeletingId(id);
    setError("");
    try {
      await onDelete(id);
    } catch (failure) {
      setError(
        failure.message || "Unable to delete the store. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section>
      <PageHeading
        title="Stores"
        subtitle="Manage your store locations, contact details, and inventory."
        actionLabel={unavailable ? undefined : "Add store"}
        onAction={() => openForm()}
      />
      {error && !editing && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search stores..."
            aria-label="Search stores"
          />
        </div>
        <span className="result-count">{stores.length} stores</span>
        <button
          type="button"
          className="secondary-button"
          onClick={onReload}
          disabled={unavailable}
        >
          Refresh
        </button>
      </div>
      <div className="store-grid">
        {stores.map((store) => {
          const selected = workspace.activeStoreId === store.id;
          const deletionReason = storeDeletionReason(workspace, store.id);
          return (
            <article
              key={store.id}
              className={`panel store-card ${selected ? "selected-store" : ""}`}
            >
              <div className="store-card-heading">
                <span className="stat-icon purple">
                  <StoreIcon size={20} />
                </span>
                {selected && (
                  <span className="status-pill available">
                    <Check size={13} /> Current store
                  </span>
                )}
              </div>
              <h2>{store.name}</h2>
              <p className="store-address">
                {store.address || "No address added"}
              </p>
              <dl className="store-contact">
                <div>
                  <dt>Phone</dt>
                  <dd>{store.phone || "?"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{store.email || "?"}</dd>
                </div>
              </dl>
              <div className="store-counts">
                <span>
                  <strong>
                    {
                      workspace.products.filter(
                        (item) => item.storeId === store.id,
                      ).length
                    }
                  </strong>{" "}
                  products
                </span>
                <span>
                  <strong>
                    {
                      workspace.orders.filter(
                        (item) => item.storeId === store.id,
                      ).length
                    }
                  </strong>{" "}
                  orders
                </span>
              </div>
              <div className="store-card-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={selected || unavailable}
                  onClick={() => onSelect(store.id)}
                >
                  {selected ? "Selected" : "Use store"}
                </button>
                <button
                  type="button"
                  className="edit-button"
                  disabled={unavailable}
                  aria-label={`Edit ${store.name}`}
                  onClick={() => openForm(store)}
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  type="button"
                  className="delete-button"
                  aria-label={`Delete ${store.name}`}
                  disabled={Boolean(deletionReason) || unavailable}
                  title={deletionReason || `Delete ${store.name}`}
                  onClick={() => remove(store.id)}
                >
                  <Trash2 size={14} />{" "}
                  {deletingId === store.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {stores.length === 0 && <EmptyState text="No stores found." />}
      <p className="access-hint">
        New stores start with an empty catalog and order list. Stores with
        products or orders in this workspace cannot be deleted, and at least one
        store must remain.
      </p>
      {editing && (
        <Modal
          title={editing.id ? "Edit store" : "Add store"}
          onClose={() => {
            if (!unavailable) setEditing(null);
          }}
          onSubmit={save}
          submitLabel={saving ? "Saving..." : "Save store"}
          busy={unavailable}
        >
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <label>
            Store name
            <input
              name="name"
              defaultValue={editing.name || ""}
              required
              maxLength={100}
              autoFocus
            />
          </label>
          <label>
            Address
            <input
              name="address"
              defaultValue={editing.address || ""}
              maxLength={250}
            />
          </label>
          <label>
            Phone
            <input
              name="phone"
              type="tel"
              defaultValue={editing.phone || ""}
              maxLength={40}
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              defaultValue={editing.email || ""}
              maxLength={150}
            />
          </label>
        </Modal>
      )}
    </section>
  );
}
