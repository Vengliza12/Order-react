import { useState } from "react";
import { sugarLevels } from "../data";
import { money } from "../utils/format";
import Modal from "./Modal";

const maxOrderQuantity = 2147483647;

export default function OrderForm({ products, onClose, onSubmit, busy }) {
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const product = products.find((item) => String(item.id) === productId);
  const items = Number(quantity);
  const validQuantity =
    Number.isInteger(items) && items >= 1 && items <= maxOrderQuantity;
  const totalCents =
    product && validQuantity ? Math.round(product.price * 100) * items : 0;
  const productTotal =
    Number.isSafeInteger(totalCents) && totalCents > 0 ? totalCents / 100 : null;

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = form.get("customer").trim();
    const sugarLevel = form.get("sugarLevel");
    const total = product ? productTotal : Number(form.get("total"));
    if (
      busy ||
      !customer ||
      !validQuantity ||
      (productId && !product) ||
      !Number.isFinite(total) ||
      total <= 0 ||
      !sugarLevels.some((option) => option.value === sugarLevel)
    )
      return;

    onSubmit({ customer, productName: product?.name, sugarLevel, items, total });
  }

  return (
    <Modal
      title="Create new order"
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Create order"
      busy={busy}
    >
      <label>
        Customer name
        <input name="customer" placeholder="Customer name" required />
      </label>
      <div className={product ? "form-row" : undefined}>
        <label>
          Product
          <select name="product" value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="">Select product</option>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {product && (
          <label>
            Unit price
            <input value={money(product.price)} readOnly />
          </label>
        )}
      </div>
      <label>
        Sugar level
        <select name="sugarLevel" defaultValue="100%" required>
          {sugarLevels.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="form-row">
        <label>
          Quantity
          <input
            name="items"
            type="number"
            min="1"
            max={maxOrderQuantity}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            required
          />
        </label>
        <label>
          Total ($)
          {product ? (
            <input key="calculated" value={productTotal?.toFixed(2) ?? ""} readOnly />
          ) : (
            <input
              key="manual"
              name="total"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="10.00"
              required
            />
          )}
        </label>
      </div>
      {product && validQuantity && productTotal === null && (
        <p className="form-error" role="alert">
          Unable to calculate a total for this price and quantity.
        </p>
      )}
    </Modal>
  );
}
