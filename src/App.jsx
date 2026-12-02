import { useEffect, useMemo, useRef, useState } from "react";
import {
  Package,
  ShoppingCart,
  TrendingUp,
  ClipboardList,
  DollarSign,
  Users,
  ArrowUpRight,
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import { sugarLevels } from "./data";
import Header from "./components/Header";
import Footer from "./components/Footer";

import Products from "./components/Products";
import Orders from "./components/Orders";
import Store from "./components/Store";
import {
  WORKSPACE_KEY,
  restoreWorkspace,
  recordsForStore,
  updateStoreRecords,
} from "./utils/stores";
import UserManagement from "./components/Users";
import Roles from "./components/Roles";
import Permissions from "./components/Permissions";
import Modal from "./components/Modal";
import PageHeading from "./components/PageHeading";
import StatusPill from "./components/StatusPill";
import { money } from "./utils/format";
import Login from "./components/Login";
import useAuth from "./hooks/useAuth";
import useUsers from "./hooks/useUsers";
import useRoles from "./hooks/useRoles";
import usePermissions from "./hooks/usePermissions";
import useStores from "./hooks/useStores";
import { pagePermissions, readStored, storeSession } from "./utils/auth";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspace, setWorkspace] = useState(() =>
    restoreWorkspace(readStored(WORKSPACE_KEY, null)),
  );
  const selectedStore =
    workspace.stores.find((store) => store.id === workspace.activeStoreId) ||
    workspace.stores[0];
  const products = useMemo(
    () => recordsForStore(workspace, selectedStore.id, "products"),
    [workspace, selectedStore.id],
  );
  const orders = useMemo(
    () => recordsForStore(workspace, selectedStore.id, "orders"),
    [workspace, selectedStore.id],
  );

  useEffect(() => {
    storeSession(WORKSPACE_KEY, workspace);
  }, [workspace]);

  function setProducts(update) {
    if (backendStores.busy) return;
    setWorkspace((current) =>
      updateStoreRecords(current, selectedStore.id, "products", update),
    );
  }

  function setOrders(update) {
    if (backendStores.busy) return;
    setWorkspace((current) =>
      updateStoreRecords(current, selectedStore.id, "orders", update),
    );
  }
  const { currentUser, role, restoring, login, logout, can } = useAuth();
  const backendStores = useStores(
    Boolean(currentUser),
    workspace,
    setWorkspace,
  );
  const managementEnabled = Boolean(
    currentUser &&
    ["users.manage", "roles.manage", "permissions.manage"].some((permission) =>
      can(permission),
    ),
  );
  const backendUsers = useUsers(managementEnabled);
  const backendRoles = useRoles(managementEnabled);
  const backendPermissions = usePermissions(managementEnabled);
  const managedAccess = {
    users: backendUsers.users,
    roles: backendRoles.roles,
    permissions: backendPermissions.permissions,
  };
  const managementLoading =
    backendUsers.loading || backendRoles.loading || backendPermissions.loading;
  const managementError = [
    backendUsers.error,
    backendRoles.error,
    backendPermissions.error,
  ]
    .filter(Boolean)
    .join(" ");
  function reloadManagement() {
    backendUsers.reload();
    backendRoles.reload();
    backendPermissions.reload();
  }
  const allowedPages = Object.keys(pagePermissions).filter((page) =>
    can(pagePermissions[page]),
  );

  const nextOrderId = useRef(
    Math.max(
      1052,
      ...workspace.orders
        .map((order) => Number(order.id.replace("ORD-", "")))
        .filter(Number.isFinite),
    ) + 1,
  );
  const [search, setSearch] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);

  const filteredProducts = useMemo(
    () =>
      products.filter((p) =>
        `${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [products, search],
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) =>
        `${o.id} ${o.customer} ${o.status} ${o.sugarLevel || ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [orders, search],
  );

  function addProduct(event) {
    event.preventDefault();
    if (!can("products.manage")) return;
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const price = Number(form.get("price"));
    const stock = Number(form.get("stock"));
    if (!name || price <= 0 || stock < 0) return;
    setProducts((current) => [
      {
        id: crypto.randomUUID(),
        name,
        category: form.get("category"),
        price,
        stock,
        status: stock > 0 ? "Available" : "Out of stock",
        emoji: "🧋",
      },
      ...current,
    ]);
    setShowProductForm(false);
  }

  function addOrder(event) {
    event.preventDefault();
    if (!can("orders.manage")) return;
    const form = new FormData(event.currentTarget);
    const customer = form.get("customer").trim();
    const total = Number(form.get("total"));
    const sugarLevel = form.get("sugarLevel");
    if (
      !customer ||
      total <= 0 ||
      !sugarLevels.some((option) => option.value === sugarLevel)
    )
      return;
    const id = `ORD-${nextOrderId.current++}`;
    setOrders((current) => [
      {
        id,
        customer,
        products: [],
        sugarLevel,
        items: Number(form.get("items")) || 1,
        total,
        status: "Pending",
        date: "Just now",
      },
      ...current,
    ]);
    setShowOrderForm(false);
  }

  function deleteProduct(id) {
    if (!can("products.manage")) return;
    setProducts((current) => current.filter((product) => product.id !== id));
  }

  function deleteOrder(id) {
    if (!can("orders.delete")) return;
    setOrders((current) =>
      current.filter((order) => order.id !== id || order.status !== "Pending"),
    );
  }

  function updateStatus(id, status) {
    if (!can("orders.manage")) return;
    setOrders((current) =>
      current.map((order) => (order.id === id ? { ...order, status } : order)),
    );
  }

  function selectStore(storeId) {
    if (
      !currentUser ||
      backendStores.busy ||
      !workspace.stores.some((store) => store.id === storeId)
    )
      return;
    setWorkspace((current) => ({ ...current, activeStoreId: storeId }));
    setSearch("");
    setShowProductForm(false);
    setShowOrderForm(false);
  }

  async function saveStore(id, fields) {
    if (!can("stores.manage"))
      throw new Error("You do not have permission to manage stores.");
    return backendStores.save(id, fields);
  }

  async function deleteStore(storeId) {
    if (!can("stores.manage"))
      throw new Error("You do not have permission to manage stores.");
    await backendStores.remove(storeId);
    setSearch("");
    setShowProductForm(false);
    setShowOrderForm(false);
  }

  function navigate(page) {
    if (!can(pagePermissions[page])) return;
    setActivePage(page);
    setSearch("");
    setSidebarOpen(false);
  }

  function handleLogout() {
    logout();
    setActivePage("Dashboard");
    setSearch("");
    setSidebarOpen(false);
    setShowProductForm(false);
    setShowOrderForm(false);
  }

  async function handleLogin(email, password) {
    const success = await login(email, password);
    if (success) {
      setActivePage("Dashboard");
      setSearch("");
      setSidebarOpen(false);
      setShowProductForm(false);
      setShowOrderForm(false);
    }
    return success;
  }

  const pageTitle = allowedPages.includes(activePage)
    ? activePage
    : allowedPages[0] || "No access";
  const revenue = orders
    .filter((o) => o.status === "Completed")
    .reduce((sum, o) => sum + o.total, 0);

  if (restoring)
    return (
      <main className="login-page">
        <section className="login-card">
          <p role="status">Checking your session...</p>
        </section>
      </main>
    );
  if (!currentUser) return <Login onLogin={handleLogin} />;
  if (backendStores.loading || backendStores.error)
    return (
      <main className="login-page">
        <section className="panel login-card">
          {backendStores.loading ? (
            <p role="status">Loading stores...</p>
          ) : (
            <>
              <p className="form-error" role="alert">
                {backendStores.error}
              </p>
              <button
                type="button"
                className="primary-button"
                onClick={backendStores.reload}
              >
                Retry
              </button>
            </>
          )}
          <button
            type="button"
            className="secondary-button"
            onClick={handleLogout}
          >
            Log out
          </button>
        </section>
      </main>
    );

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        activePage={pageTitle}
        allowedPages={allowedPages}
        currentUser={currentUser}
        role={role}
        onLogout={handleLogout}
        orderCount={orders.length}
        onClose={() => setSidebarOpen(false)}
        onNavigate={navigate}
      />

      <div className="main-column">
        <Header
          pageTitle={pageTitle}
          onOpenMenu={() => setSidebarOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
          stores={workspace.stores}
          selectedStoreId={selectedStore.id}
          storesBusy={backendStores.busy}
          onSelectStore={selectStore}
        />

        <main className="content">
          {[...workspace.products, ...workspace.orders].some(
            (record) =>
              !workspace.stores.some((store) => store.id === record.storeId),
          ) && (
            <p role="status" className="access-hint">
              Some saved products or orders belong to a removed store. Their
              local records are preserved.
            </p>
          )}
          {pageTitle === "Dashboard" && (
            <Dashboard
              orders={orders}
              products={products}
              revenue={revenue}
              onNavigate={navigate}
              currentUser={currentUser}
              allowedPages={allowedPages}
              store={selectedStore}
            />
          )}
          {pageTitle === "Products" && (
            <Products
              key={selectedStore.id}
              products={filteredProducts}
              search={search}
              onSearchChange={setSearch}
              onAddProduct={() => setShowProductForm(true)}
              onDeleteProduct={deleteProduct}
            />
          )}
          {pageTitle === "Orders" && (
            <Orders
              key={selectedStore.id}
              store={selectedStore}
              orders={filteredOrders}
              search={search}
              onSearchChange={setSearch}
              onCreateOrder={() => setShowOrderForm(true)}
              onUpdateStatus={updateStatus}
              onDeleteOrder={deleteOrder}
              canDelete={can("orders.delete")}
            />
          )}
          {pageTitle === "Stores" && (
            <Store
              workspace={workspace}
              onSave={saveStore}
              onDelete={deleteStore}
              onSelect={selectStore}
              busy={backendStores.busy}
              onReload={backendStores.reload}
            />
          )}
          {pageTitle === "Users" && (
            <UserManagement
              access={managedAccess}
              onSave={backendUsers.save}
              onDelete={backendUsers.remove}
              loading={managementLoading}
              loadError={managementError}
              onRetry={reloadManagement}
            />
          )}
          {pageTitle === "Roles" && (
            <Roles
              access={managedAccess}
              onSave={backendRoles.save}
              onDelete={backendRoles.remove}
              loading={managementLoading}
              loadError={managementError}
              onRetry={reloadManagement}
            />
          )}
          {pageTitle === "Permissions" && (
            <Permissions
              access={managedAccess}
              onSave={backendPermissions.save}
              onDelete={backendPermissions.remove}
              loading={managementLoading}
              loadError={managementError}
              onRetry={reloadManagement}
            />
          )}
          {allowedPages.length === 0 && (
            <div className="panel">
              <h2>No pages assigned</h2>
              <p>Contact your administrator to update your role permissions.</p>
            </div>
          )}
        </main>

        <Footer />
      </div>

      {showProductForm && can("products.manage") && (
        <Modal
          title="Add new product"
          onClose={() => setShowProductForm(false)}
          onSubmit={addProduct}
          submitLabel="Save product"
        >
          <label>
            Product name
            <input name="name" placeholder="e.g. Vanilla Latte" required />
          </label>
          <div className="form-row">
            <label>
              Category
              <select name="category">
                <option>Coffee</option>
                <option>Tea</option>
                <option>Drinks</option>
                <option>Bakery</option>
                <option>Food</option>
              </select>
            </label>
            <label>
              Price ($)
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="3.50"
                required
              />
            </label>
          </div>
          <label>
            Stock quantity
            <input
              name="stock"
              type="number"
              min="0"
              placeholder="20"
              required
            />
          </label>
        </Modal>
      )}
      {showOrderForm && can("orders.manage") && (
        <Modal
          title="Create new order"
          onClose={() => setShowOrderForm(false)}
          onSubmit={addOrder}
          submitLabel="Create order"
        >
          <label>
            Customer name
            <input name="customer" placeholder="Customer name" required />
          </label>
          <label>
            products
            <select name="products" defaultValue="">
              <option value="" disabled>
                Select product
              </option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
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
              Number of items
              <input
                name="items"
                type="number"
                min="1"
                defaultValue="1"
                required
              />
            </label>
            <label>
              Total ($)
              <input
                name="total"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="10.00"
                required
              />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Dashboard({
  orders,
  products,
  revenue,
  onNavigate,
  currentUser,
  allowedPages,
  store,
}) {
  const completed = orders.filter((o) => o.status === "Completed").length;
  const pending = orders.filter(
    (o) => o.status === "Pending" || o.status === "Preparing",
  ).length;
  const stats = [
    {
      label: "Total revenue",
      value: money(revenue),
      change: "+12.8%",
      icon: DollarSign,
      color: "purple",
      note: "from completed orders",
    },
    {
      label: "Total orders",
      value: orders.length.toString(),
      change: "+8.2%",
      icon: ClipboardList,
      color: "blue",
      note: "all-time orders",
    },
    {
      label: "Products",
      value: products.length.toString(),
      change: `${products.filter((p) => p.stock > 0).length} active`,
      icon: Package,
      color: "orange",
      note: "in your catalog",
    },
    {
      label: "Completed orders",
      value: completed.toString(),
      change: `${pending} in progress`,
      icon: Users,
      color: "green",
      note: "successfully fulfilled",
    },
  ];
  return (
    <section>
      <PageHeading
        title="Dashboard"
        subtitle={`Here's what's happening at ${store.name} today.`}
        actionLabel={
          allowedPages.includes("Orders") ? "Create order" : undefined
        }
        onAction={() => onNavigate("Orders")}
      />
      <div className="welcome-banner">
        <div>
          <span className="welcome-kicker">MONDAY, NOVEMBER 16, 2026</span>
          <h2>
            Welcome, {currentUser.name.split(" ")[0]} <span>✦</span>
          </h2>
          <p>Here's a quick overview of your store's performance.</p>
        </div>
        <div className="banner-art">☕</div>
      </div>
      <div className="stats-grid">
        {stats.map(({ label, value, change, icon: Icon, color, note }) => (
          <div className="stat-card" key={label}>
            <div className="stat-top">
              <span>{label}</span>
              <span className={`stat-icon ${color}`}>
                <Icon size={18} />
              </span>
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-bottom">
              <span className="stat-change">
                <TrendingUp size={13} />
                {change}
              </span>
              <span>{note}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent orders</h3>
              <p>Your latest customer activity</p>
            </div>
            {allowedPages.includes("Orders") && (
              <button
                className="text-button"
                onClick={() => onNavigate("Orders")}
              >
                View all <ArrowUpRight size={15} />
              </button>
            )}
          </div>
          <div className="recent-list">
            {orders.slice(0, 4).map((o) => (
              <div className="recent-row" key={o.id}>
                <div className="order-avatar">
                  <ShoppingCart size={17} />
                </div>
                <div className="recent-info">
                  <strong>{o.customer}</strong>
                  <span>
                    {o.id} · {o.date}
                  </span>
                </div>
                <div className="recent-total">{money(o.total)}</div>
                <StatusPill status={o.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <h3>Quick actions</h3>
              <p>Common store tasks</p>
            </div>
          </div>
          {allowedPages.includes("Products") && (
            <button
              className="quick-action"
              onClick={() => onNavigate("Products")}
            >
              <span className="quick-icon purple">
                <Package size={18} />
              </span>
              <span>
                <strong>Manage products</strong>
                <small>Update your product catalog</small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          )}
          {allowedPages.includes("Orders") && (
            <button
              className="quick-action"
              onClick={() => onNavigate("Orders")}
            >
              <span className="quick-icon blue">
                <ShoppingCart size={18} />
              </span>
              <span>
                <strong>View all orders</strong>
                <small>Check order status and details</small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          )}
          <div className="inventory-note">
            <span className="inventory-dot" />
            <span>
              <strong>
                {products.filter((p) => p.stock === 0).length} products
              </strong>{" "}
              are out of stock
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default App;
