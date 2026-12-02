import { LayoutDashboard, Package, ShoppingCart, Users, Store, Shield, KeyRound, Coffee, X, ArrowUpRight, LogOut } from 'lucide-react'
import { getInitials } from '../utils/auth'

export default function Sidebar({ isOpen, activePage, orderCount, onClose, onNavigate, allowedPages, currentUser, role, onLogout }) {
  return (
    <>
      {isOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Coffee size={21} /></div>
          <span>orderly<span className="brand-dot">.</span></span>
          <button className="close-sidebar" onClick={onClose} aria-label="Close sidebar"><X size={19} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {[
            { name: 'Dashboard', icon: LayoutDashboard },
            { name: 'Products', icon: Package },
            { name: 'Orders', icon: ShoppingCart },
            { name: 'Stores', icon: Store },
            { name: 'Users', icon: Users },
            { name: 'Roles', icon: Shield },
            { name: 'Permissions', icon: KeyRound },
          ].filter(({ name }) => allowedPages.includes(name)).map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${activePage === name ? 'active' : ''}`} onClick={() => onNavigate(name)}>
              <Icon size={19} /><span>{name}</span>
              {name === 'Orders' && <span className="nav-count">{orderCount}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {/* <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Need a hand?</strong>
            <p>Check out our quick guide to get started.</p>
            <button onClick={() => alert('Help center will be connected in a future version.')}>View guide <ArrowUpRight size={14} /></button>
          </div> */}
          <div className="profile">
            <div className="avatar">{getInitials(currentUser.name)}</div>
            <div className="profile-info"><strong>{currentUser.name}</strong><span>{role.name}</span></div>
            <button className="icon-button" onClick={onLogout} aria-label="Log out" title="Log out"><LogOut size={18} /></button>
          </div>
        </div>
      </aside>
    </>
  )
}
