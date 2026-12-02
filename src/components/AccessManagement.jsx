import { useState } from 'react';
import { Search, Pencil, Trash2 } from 'lucide-react';
import PageHeading from './PageHeading';
import EmptyState from './EmptyState';
import Modal from './Modal';

const settings = {
  Users: { collection: 'users', singular: 'user', subtitle: 'Manage team members and assign their roles.' },
  Roles: { collection: 'roles', singular: 'role', subtitle: 'Define team roles and choose their permissions.' },
  Permissions: { collection: 'permissions', singular: 'permission', subtitle: 'Manage the permissions available to your roles.' },
};

export default function AccessManagement({ page, access, onSave, onDelete, loading = false, loadError = '', onRetry }) {
  const { collection, singular, subtitle } = settings[page];
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const unavailable = loading || Boolean(loadError) || saving || Boolean(deletingId);
  const { users, roles, permissions } = access;
  const records = access[collection].filter((record) =>
    [record.name, record.email, record.description, record.id,
      collection === 'users' ? roles.find((role) => role.id === record.roleId)?.name : '']
      .filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()),
  );

  function openForm(record = {}) {
    setError('');
    setEditing(record);
  }

  async function save(event) {
    event.preventDefault();
    if (unavailable) return;
    setSaving(true);
    setError('');
    try {
      await saveRecord(event);
    } catch (failure) {
      setError(failure.message || 'Unable to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function saveRecord(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get('name').trim();
    if (!name) return setError('Enter a name.');
    const duplicateName = access[collection].some((record) =>
      record.id !== editing.id && record.name.toLowerCase() === name.toLowerCase(),
    );
    if (collection !== 'users' && duplicateName) return setError('This name is already in use.');

    const record = { ...editing, name };
    if (collection === 'users') {
      const email = form.get('email').trim().toLowerCase();
      if (users.some((user) => user.id !== editing.id && user.email.toLowerCase() === email)) {
        return setError('This email address is already in use.');
      }
      const roleId = form.get('roleId');
      if (!roles.some((role) => role.id === roleId)) return setError('Choose an existing role.');
      const password = form.get('password');
      if ((!editing.id || password) && password.length < 8) return setError('Use a password with at least 8 characters.');
      await onSave(editing.id, { name, email, roleId, status: form.get('status'), ...(password ? { password } : {}) });
      setEditing(null);
      setError('');
      return;
    } else {
      record.description = form.get('description').trim();
      if (collection === 'roles') {
        record.permissionIds = form.getAll('permissionIds').filter((id) => permissions.some((permission) => permission.id === id));
        await onSave(editing.id, { name, description: record.description, permissionIds: record.permissionIds });
        setEditing(null);
        setError('');
        return;
      } else {
        const id = form.get('key').trim().toLowerCase();
        if (!/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(id)) {
          return setError('Use a permission key such as products.manage.');
        }
        if (permissions.some((permission) => permission.id !== editing.id && permission.id === id)) {
          return setError('This permission key is already in use.');
        }
        record.id = id;
        await onSave(editing.id, { key: id, name, description: record.description });
      }
    }

    setEditing(null);
    setError('');
  }

  function deletionReason(record) {
    if (collection === 'roles' && users.some((user) => user.roleId === record.id)) return 'Reassign users before deleting this role.';
    if (collection === 'permissions' && record.builtIn) return 'Built-in permissions cannot be deleted.';
    if (collection === 'permissions' && roles.some((role) => role.permissionIds.includes(record.id))) return 'Remove this permission from roles before deleting it.';
    return '';
  }

  async function remove(record) {
    if (unavailable) return;
    if (deletionReason(record)) return;
    setError('');
    setDeletingId(record.id);
    try {
      await onDelete(record.id);
    } catch (failure) {
      setError(failure.message || 'Unable to delete. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section>
      <PageHeading title={page} subtitle={subtitle} actionLabel={!unavailable ? `Add ${singular}` : undefined} onAction={() => openForm()} />
      {loading && <p role="status">Loading {page.toLowerCase()}...</p>}
      {loadError && <div className="form-error" role="alert">{loadError} <button type="button" className="secondary-button" onClick={onRetry}>Retry</button></div>}
      {error && !editing && <p className="form-error" role="alert">{error}</p>}
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input aria-label={`Search ${page.toLowerCase()}`} placeholder={`Search ${page.toLowerCase()}...`} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <span className="result-count">{records.length} {page.toLowerCase()}</span>
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>NAME</th>
              {collection === 'users' ? <><th>EMAIL</th><th>ROLE</th><th>STATUS</th></> : <>
                <th>DESCRIPTION</th>
                {collection === 'roles' ? <><th>PERMISSIONS</th><th>USERS</th></> : <><th>KEY</th><th>ROLES</th></>}
              </>}
              <th>ACTIONS</th>
            </tr></thead>
            <tbody>{records.map((record) => {
              const reason = deletionReason(record);
              return <tr key={record.id}>
                <td className="strong-cell">{record.name}</td>
                {collection === 'users' ? <>
                  <td>{record.email}</td>
                  <td>{roles.find((role) => role.id === record.roleId)?.name || 'Unassigned'}</td>
                  <td><span className={`status-pill ${record.status === 'Active' ? 'available' : 'cancelled'}`}>{record.status}</span></td>
                </> : <>
                  <td className="access-description">{record.description || '—'}</td>
                  {collection === 'roles' ? <>
                    <td>{record.permissionIds.length}</td>
                    <td>{users.filter((user) => user.roleId === record.id).length}</td>
                  </> : <>
                    <td><code>{record.id}</code></td>
                    <td>{roles.filter((role) => role.permissionIds.includes(record.id)).length}</td>
                  </>}
                </>}
                <td><div className="row-actions">
                  <button type="button" className="edit-button" disabled={unavailable} aria-label={`Edit ${record.name}`} onClick={() => openForm(record)}><Pencil size={14} /> Edit</button>
                  <button type="button" className="delete-button" disabled={Boolean(reason) || unavailable} title={reason || `Delete ${record.name}`} aria-label={`Delete ${record.name}`} onClick={() => remove(record)}><Trash2 size={14} /> {deletingId === record.id ? 'Deleting...' : 'Delete'}</button>
                </div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {!loading && !loadError && records.length === 0 && <EmptyState text={`No ${page.toLowerCase()} found.`} />}
      </div>
      {collection === 'roles' && <p className="access-hint">Reassign users before deleting their role.</p>}
      {collection === 'permissions' && <p className="access-hint">Built-in permissions are required. Remove a custom permission from roles before deleting it.</p>}

      {editing && <Modal title={`${editing.id ? 'Edit' : 'Add'} ${singular}`} onClose={() => { if (!saving) setEditing(null); }} onSubmit={save} busy={saving} submitLabel={saving ? "Saving..." : `Save ${singular}`}>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label>Name<input name="name" defaultValue={editing.name || ''} maxLength={100} required autoFocus /></label>
        {collection === 'users' ? <>
          <label>Email<input name="email" type="email" defaultValue={editing.email || ''} maxLength={254} required /></label>
          <label>{editing.id ? 'New password (leave blank to keep current)' : 'Password'}<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={1024} required={!editing.id} /></label>
          <div className="form-row">
            <label>Role<select name="roleId" defaultValue={editing.roleId || ''} required>
              <option value="" disabled>Select a role</option>
              {editing.roleId && !roles.some((role) => role.id === editing.roleId) && <option value={editing.roleId} disabled>Unavailable role — choose a role</option>}
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select></label>
            <label>Status<select name="status" defaultValue={editing.status || 'Active'}><option>Active</option><option>Inactive</option></select></label>
          </div>
          {roles.length === 0 && <p className="access-hint">Create a role before adding a user.</p>}
        </> : <>
          {collection === 'permissions' && <label>Permission key<input name="key" placeholder="e.g. products.manage" defaultValue={editing.id || ''} maxLength={100} readOnly={Boolean(editing.id)} pattern="[a-z][a-z0-9]*([._\-][a-z0-9]+)*" required /></label>}
          <label>Description<input name="description" defaultValue={editing.description || ''} maxLength={250} /></label>
          {collection === 'roles' && <fieldset className="permission-options">
            <legend>Permissions</legend>
            {permissions.map((permission) => <label key={permission.id} className="permission-option">
              <input type="checkbox" name="permissionIds" value={permission.id} defaultChecked={editing.permissionIds?.includes(permission.id) || false} />
              <span>{permission.name}<small>{permission.id}</small></span>
            </label>)}
            {permissions.length === 0 && <p className="access-hint">Add permissions from the Permissions page.</p>}
          </fieldset>}
        </>}
      </Modal>}
    </section>
  );
}
