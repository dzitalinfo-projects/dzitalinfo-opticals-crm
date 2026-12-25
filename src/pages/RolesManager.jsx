import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';

// ── Permission groups & keys ─────────────────────────────────────────
const PERMISSION_GROUPS = [
  {
    group: 'Dashboard',
    perms: ['view_dashboard'],
  },
  {
    group: 'Master Data',
    perms: ['view_accounts', 'edit_accounts', 'delete_accounts', 'view_products', 'edit_products', 'delete_products', 'view_company', 'edit_company'],
  },
  {
    group: 'Purchase',
    perms: ['view_purchase', 'add_purchase', 'edit_purchase', 'delete_purchase'],
  },
  {
    group: 'Sales',
    perms: ['view_sales', 'add_sales', 'edit_sales', 'delete_sales'],
  },
  {
    group: 'Reports',
    perms: ['view_sales_report', 'view_purchase_report', 'view_stock_report', 'view_pending_report', 'view_barcode_report', 'view_customer_report', 'view_dob_report', 'view_today_report'],
  },
  {
    group: 'Settings',
    perms: ['manage_roles', 'manage_users', 'manage_payment_modes'],
  },
];

const PERM_LABELS = {
  view_dashboard: 'View Dashboard',
  view_accounts: 'View Accounts', edit_accounts: 'Add/Edit Accounts', delete_accounts: 'Delete Accounts',
  view_products: 'View Products', edit_products: 'Add/Edit Products', delete_products: 'Delete Products',
  view_company: 'View Company', edit_company: 'Edit Company',
  view_purchase: 'View Purchases', add_purchase: 'Add Purchase', edit_purchase: 'Edit Purchase', delete_purchase: 'Delete Purchase',
  view_sales: 'View Sales', add_sales: 'Add Sale', edit_sales: 'Edit Sale', delete_sales: 'Delete Sale',
  view_sales_report: 'Sales Report', view_purchase_report: 'Purchase Report', view_stock_report: 'Stock Report',
  view_pending_report: 'Pending Report', view_barcode_report: 'Barcode Report', view_customer_report: 'Customer Info',
  view_dob_report: 'DOB Report', view_today_report: "Today's Activity",
  manage_roles: 'Manage Roles', manage_users: 'Manage Users', manage_payment_modes: 'Payment Modes',
};

const ALL_PERMS = Object.keys(PERM_LABELS);

const emptyRole = { role_name: '', description: '', is_active: 1, permissions: [] };

export default function RolesManager() {
  const [roles, setRoles] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyRole);
  const [loading, setLoading] = useState(false);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_roles`);
      setRoles(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { fetchRoles(); }, []);

  const openAdd = () => { setForm(emptyRole); setShowModal(true); };
  const openEdit = (r) => {
    setForm({
      ...r,
      permissions: typeof r.permissions === 'string'
        ? JSON.parse(r.permissions || '[]')
        : (r.permissions || []),
    });
    setShowModal(true);
  };

  const togglePerm = (perm) => {
    setForm(f => ({
      ...f,
      permissions: f.permissions.includes(perm)
        ? f.permissions.filter(p => p !== perm)
        : [...f.permissions, perm],
    }));
  };

  const toggleGroup = (perms) => {
    const allOn = perms.every(p => form.permissions.includes(p));
    setForm(f => ({
      ...f,
      permissions: allOn
        ? f.permissions.filter(p => !perms.includes(p))
        : [...new Set([...f.permissions, ...perms])],
    }));
  };

  const selectAll = () => setForm(f => ({ ...f, permissions: [...ALL_PERMS] }));
  const clearAll  = () => setForm(f => ({ ...f, permissions: [] }));

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = { ...form, permissions: JSON.stringify(form.permissions) };
    const res = await axios.post(`${API_BASE_URL}api?action=save_role`, payload);
    if (res.data.status === 'success') {
      setShowModal(false);
      fetchRoles();
    } else { alert(res.data.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this role? Users assigned to it may lose access.')) return;
    await axios.get(`${API_BASE_URL}api?action=delete_role&id=${id}`);
    fetchRoles();
  };

  const badgeColor = (roleName) => {
    const map = { Admin: '#ef4444', Manager: '#f59e0b', Cashier: '#10b981', Staff: '#6366f1', Viewer: '#64748b' };
    return map[roleName] || '#6366f1';
  };

  return (
    <div className="w-full bg-white rounded shadow-sm border-t-4 border-purple-600 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between p-2 border-b bg-slate-50 gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-md font-black text-slate-800 uppercase tracking-tighter">
            🛡️ Roles & Permissions
          </h2>
          <span className="text-[10px] font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
            {roles.length} roles
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchRoles} className="bg-slate-200 p-1.5 rounded hover:bg-slate-300 text-xs">🔄</button>
          <button
            onClick={openAdd}
            className="bg-purple-600 text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-purple-700 shadow-md uppercase"
          >
            + New Role
          </button>
        </div>
      </div>

      {/* Roles Grid */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <p className="text-slate-400 text-sm col-span-3 text-center p-8">Loading roles...</p>}
        {!loading && roles.length === 0 && (
          <div className="col-span-3 text-center p-12 text-slate-400 italic text-sm">
            No roles created yet. Click "+ New Role" to start.
          </div>
        )}
        {roles.map(role => {
          const perms = typeof role.permissions === 'string'
            ? JSON.parse(role.permissions || '[]')
            : (role.permissions || []);
          return (
            <div key={role.id} style={{ borderTop: `3px solid ${badgeColor(role.role_name)}` }}
              className="bg-white border rounded-lg shadow-sm hover:shadow-md transition overflow-hidden">
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span style={{ background: badgeColor(role.role_name) }}
                      className="text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                      {role.role_name}
                    </span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      role.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                    }`}>
                      {role.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(role)} className="text-blue-600 text-[10px] font-bold hover:underline">Edit</button>
                    <button onClick={() => handleDelete(role.id)} className="text-red-600 text-[10px] font-bold hover:underline">Del</button>
                  </div>
                </div>
                {role.description && (
                  <p className="text-[10px] text-slate-500 mb-3">{role.description}</p>
                )}
                <div className="flex flex-wrap gap-1 mt-2">
                  {perms.length === 0 && <span className="text-[9px] text-slate-400 italic">No permissions</span>}
                  {perms.slice(0, 8).map(p => (
                    <span key={p} className="bg-slate-100 text-slate-600 text-[9px] px-1.5 py-0.5 rounded font-medium">
                      {PERM_LABELS[p] || p}
                    </span>
                  ))}
                  {perms.length > 8 && (
                    <span className="bg-purple-100 text-purple-700 text-[9px] px-1.5 py-0.5 rounded font-bold">
                      +{perms.length - 8} more
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[9px] text-slate-400">
                  {perms.length} / {ALL_PERMS.length} permissions
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-start z-[70] p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-xl w-full max-w-2xl shadow-2xl my-8">
            <div className="p-4 border-b flex justify-between items-center bg-gradient-to-r from-purple-600 to-indigo-600 rounded-t-xl">
              <h3 className="font-black text-white text-sm uppercase tracking-wide">
                {form.id ? '✏️ Edit Role' : '🛡️ Create New Role'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-white/70 text-xl font-bold hover:text-white">&times;</button>
            </div>

            <div className="p-5 space-y-4">
              {/* Role Name + Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Role Name *</label>
                  <input
                    required
                    className="border p-2 rounded text-xs font-bold w-full uppercase outline-none focus:border-purple-500"
                    value={form.role_name || ''}
                    onChange={e => setForm({ ...form, role_name: e.target.value })}
                    placeholder="e.g. Manager"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Status</label>
                  <select
                    className="border p-2 rounded text-xs font-bold w-full outline-none focus:border-purple-500"
                    value={form.is_active}
                    onChange={e => setForm({ ...form, is_active: parseInt(e.target.value) })}
                  >
                    <option value={1}>Active</option>
                    <option value={0}>Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Description</label>
                <input
                  className="border p-2 rounded text-xs w-full outline-none focus:border-purple-500"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description of this role..."
                />
              </div>

              {/* Permissions */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-black text-slate-700 uppercase">Permissions</label>
                  <div className="flex gap-2">
                    <button type="button" onClick={selectAll}
                      className="text-[9px] font-bold text-green-600 border border-green-300 px-2 py-0.5 rounded hover:bg-green-50">
                      ✅ All
                    </button>
                    <button type="button" onClick={clearAll}
                      className="text-[9px] font-bold text-red-600 border border-red-300 px-2 py-0.5 rounded hover:bg-red-50">
                      ✕ Clear
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border rounded-lg p-3 bg-slate-50 max-h-72 overflow-y-auto">
                  {PERMISSION_GROUPS.map(({ group, perms }) => {
                    const allOn = perms.every(p => (form.permissions || []).includes(p));
                    const someOn = perms.some(p => (form.permissions || []).includes(p));
                    return (
                      <div key={group}>
                        <div className="flex items-center gap-2 mb-1.5">
                          <button type="button" onClick={() => toggleGroup(perms)}
                            className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition ${
                              allOn ? 'bg-purple-600 text-white' : someOn ? 'bg-purple-200 text-purple-800' : 'bg-slate-200 text-slate-600'
                            }`}>
                            {group}
                          </button>
                          <span className="text-[8px] text-slate-400">(click to toggle all)</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 ml-2">
                          {perms.map(perm => {
                            const on = (form.permissions || []).includes(perm);
                            return (
                              <button
                                key={perm}
                                type="button"
                                onClick={() => togglePerm(perm)}
                                className={`text-[9px] font-bold px-2 py-1 rounded transition border ${
                                  on
                                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                    : 'bg-white text-slate-500 border-slate-300 hover:border-purple-400'
                                }`}
                              >
                                {on ? '✓ ' : ''}{PERM_LABELS[perm]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[9px] text-slate-400 mt-1">
                  {(form.permissions || []).length} of {ALL_PERMS.length} permissions selected
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 flex justify-end gap-2 border-t rounded-b-xl">
              <button type="button" onClick={() => setShowModal(false)}
                className="px-5 py-1.5 rounded text-xs font-bold text-slate-600 hover:bg-slate-200">
                Cancel
              </button>
              <button type="submit"
                className="bg-purple-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-purple-700 transition">
                💾 Save Role
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}