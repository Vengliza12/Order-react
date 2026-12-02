export const initialPermissions = [
  { id: 'stores.manage', name: 'Manage stores', description: 'Create and manage store locations.' },
  { id: 'dashboard.view', name: 'View dashboard', description: 'View store performance and recent activity.' },
  { id: 'products.manage', name: 'Manage products', description: 'Create and delete products.' },
  { id: 'orders.manage', name: 'Manage orders', description: 'Create orders and update their status.' },
  { id: 'orders.delete', name: 'Delete pending orders', description: 'Delete orders while their status is Pending.' },
  { id: 'users.manage', name: 'Manage users', description: 'Manage team members and role assignments.' },
  { id: 'roles.manage', name: 'Manage roles', description: 'Manage roles and their permissions.' },
  { id: 'permissions.manage', name: 'Manage permissions', description: 'Maintain the permission catalog.' },
];

export const initialRoles = [
  { id: 'admin', name: 'Administrator', description: 'Full store administration.', permissionIds: initialPermissions.map((permission) => permission.id) },
  { id: 'manager', name: 'Store Manager', description: 'Manage daily store operations.', permissionIds: ['dashboard.view', 'products.manage', 'orders.manage', 'orders.delete'] },
  { id: 'staff', name: 'Staff', description: 'Process customer orders.', permissionIds: ['dashboard.view', 'orders.manage'] },
];

