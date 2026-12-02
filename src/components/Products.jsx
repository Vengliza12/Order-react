import { Pencil, Search, Trash2 } from "lucide-react";
import PageHeading from "./PageHeading";
import EmptyState from "./EmptyState";
import { money } from "../utils/format";

export default function Products({
  products,
  search,
  onSearchChange,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
}) {
  return (
    <section>
      <PageHeading
        title="Products"
        subtitle="Manage your menu and prices."
        actionLabel={onAddProduct ? "Add product" : undefined}
        onAction={onAddProduct}
      />
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products..."
          />
        </div>
        <span className="result-count">{products.length} products</span>
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="product-cell">
                      <span className="product-emoji">{p.emoji}</span>
                      <strong>{p.name}</strong>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td className="strong-cell">{money(p.price)}</td>
                  <td>
                    <div className="row-actions">
                      {onEditProduct && (
                        <button
                          type="button"
                          className="edit-button"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => onEditProduct(p)}
                        >
                          <Pencil size={15} /> Edit
                        </button>
                      )}
                      {onDeleteProduct && (
                        <button
                          type="button"
                          className="delete-button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => onDeleteProduct(p.id)}
                        >
                          <Trash2 size={15} /> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length === 0 && <EmptyState text="No products found." />}
      </div>
    </section>
  );
}
