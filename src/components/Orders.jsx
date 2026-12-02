import { useCallback, useState } from "react";
import { Search, Trash2, FileText } from "lucide-react";
import PageHeading from "./PageHeading";
import StatusPill from "./StatusPill";
import EmptyState from "./EmptyState";
import Invoice from "./Invoice";
import { money } from "../utils/format";

const orderStatuses = ["Pending", "Preparing", "Completed", "Cancelled"];
const statusFilters = ["All", ...orderStatuses];

export default function Orders({
  orders,
  store,
  search,
  onSearchChange,
  onCreateOrder,
  onUpdateStatus,
  onDeleteOrder,
  canDelete = true,
}) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [invoice, setInvoice] = useState(null);
  const visibleOrders = statusFilter === "All"
    ? orders
    : orders.filter((order) => order.status === statusFilter);
  const closeInvoice = useCallback(() => setInvoice(null), []);
  const invoiceOrder = invoice && orders.find((order) => order.id === invoice.orderId && order.status === "Completed");

  function generateInvoice(order) {
    if (order.status !== "Completed") return;
    setInvoice({ orderId: order.id, generatedAt: new Date() });
  }

  return (
    <section>
      <PageHeading
        title="Orders"
        subtitle="Track and manage all customer orders."
        actionLabel="Create order"
        onAction={onCreateOrder}
      />
      <div className="order-status-filters" role="group" aria-label="Filter orders by status">
        {statusFilters.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {status === "All" ? "All orders" : status}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search orders..."
          />
        </div>
        <span className="result-count" role="status">
          {visibleOrders.length} {visibleOrders.length === 1 ? "order" : "orders"}
        </span>
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>CUSTOMER</th>
                <th>QUANTITY</th>
                <th>SUGAR</th>
                <th>TOTAL</th>
                <th>DATE</th>
                <th>STATUS</th>
                <th>UPDATE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((o) => (
                <tr key={o.id}>
                  <td className="order-id">{o.id}</td>
                  <td className="strong-cell">{o.customer}</td>
                  <td>{o.items}</td>
                  <td>{o.sugarLevel || "Not specified"}</td>
                  <td className="strong-cell">{money(o.total)}</td>
                  <td className="date-cell">{o.date}</td>
                  <td>
                    <StatusPill status={o.status} />
                  </td>
                  <td>
                    <select
                      className="status-select"
                      aria-label={`Update ${o.id} status`}
                      value={o.status}
                      onChange={(e) => onUpdateStatus(o.id, e.target.value)}
                    >
                      {orderStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </td>
                  <td>
                    {o.status === "Completed" && (
                      <button
                        type="button"
                        className="invoice-button"
                        aria-label={`Generate invoice for order ${o.id}`}
                        onClick={() => generateInvoice(o)}
                      >
                        <FileText size={15} /> Generate invoice
                      </button>
                    )}
                    {canDelete && o.status === "Pending" && <button
                      type="button"
                      className="delete-button"
                      aria-label={`Delete order ${o.id}`}
                      onClick={() => onDeleteOrder(o.id)}
                    >
                      <Trash2 size={15} /> Delete
                    </button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visibleOrders.length === 0 && (
          <EmptyState text={statusFilter === "All" ? "No orders found." : `No ${statusFilter.toLowerCase()} orders found.`} />
        )}
      </div>
      {invoiceOrder && <Invoice store={store} order={invoiceOrder} generatedAt={invoice.generatedAt} onClose={closeInvoice} />}
    </section>
  );
}
