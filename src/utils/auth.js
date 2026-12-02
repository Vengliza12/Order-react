export const SESSION_KEY = 'orderly.session.v2';

export const pagePermissions = {
  Dashboard: 'dashboard.view', Products: 'products.manage', Orders: 'orders.manage',
  Users: 'users.manage', Roles: 'roles.manage', Permissions: 'permissions.manage', Stores: 'stores.manage',
};

export function readStored(key, fallback) {
  try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function storeSession(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Continue in memory when browser storage is unavailable.
  }
}

export function getInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}
