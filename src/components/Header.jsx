import { Menu, Bell, LogOut } from "lucide-react";
import { getInitials } from "../utils/auth";

export default function Header({
  pageTitle,
  onOpenMenu,
  currentUser,
  onLogout,
  stores,
  selectedStoreId,
  onSelectStore,
  storesBusy = false,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="menu-button"
          onClick={onOpenMenu}
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>
        <div className="breadcrumb">
          Workspace <span>/</span> <strong>{pageTitle}</strong>
        </div>
      </div>
      <div className="topbar-right">
        <div className="store-switch">
          <span className="store-dot" />
          <select
            aria-label="Select store"
            value={selectedStoreId}
            disabled={storesBusy}
            onChange={(event) => onSelectStore(event.target.value)}
          >
            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
        </div>
        <button className="icon-button notification" aria-label="Notifications">
          <Bell size={19} />
          <i />
        </button>
        <div className="top-avatar" title={currentUser.name}>
          {getInitials(currentUser.name)}
        </div>
        <button className="logout-button" onClick={onLogout}>
          <LogOut size={16} />
          <span>Log out</span>
        </button>
      </div>
    </header>
  );
}
