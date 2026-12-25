import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function UserMaster() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [formData, setFormData] = useState({
    username: '', password: '', full_name: '', role: '', role_id: '', branch_name: '', is_active: 1
  });

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_users`);
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
  };

  const fetchRoles = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_roles`);
      setRoles(Array.isArray(res.data) ? res.data.filter(r => r.is_active == 1) : []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchUsers(); fetchRoles(); }, []);

  const filtered = users.filter(u =>
    (u.username?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (u.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (u.role?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const openAdd = () => {
    setFormData({ username: '', password: '', full_name: '', role: '', role_id: '', branch_name: '', is_active: 1 });
    setShowPass(false);
    setShowModal(true);
  };

  const openEdit = (u) => {
    setFormData({ ...u, password: '' }); // don't prefill password on edit
    setShowPass(false);
    setShowModal(true);
  };

  const handleRoleChange = (roleId) => {
    const selected = roles.find(r => r.id == roleId);
    setFormData(f => ({
      ...f,
      role_id: roleId,
      role: selected ? selected.role_name : ''
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=save_user`, formData);
      if (res.data.status === 'success') {
        setShowModal(false);
        fetchUsers();
      } else {
        alert('Error: ' + res.data.message);
      }
    } catch (err) { alert('Server error'); }
  };

  const handleDelete = async (id, username) => {
    if (!window.confirm(`Delete user "${username}"? This cannot be undone.`)) return;
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=delete_user&id=${id}`);
      if (res.data.status === 'success') fetchUsers();
      else alert(res.data.message);
    } catch (err) { alert('Server error'); }
  };

  const handleFocus = (e) => e.target.select();

  const roleBadgeColor = (roleName) => {
    const map = {
      'admin': 'bg-red-100 text-red-700 border-red-200',
      'manager': 'bg-amber-100 text-amber-700 border-amber-200',
      'cashier': 'bg-green-100 text-green-700 border-green-200',
      'staff': 'bg-indigo-100 text-indigo-700 border-indigo-200',
      'viewer': 'bg-slate-100 text-slate-600 border-slate-200',
    };
    return map[(roleName || '').toLowerCase()] || 'bg-purple-100 text-purple-700 border-purple-200';
  };

  return (
    <div className="w-full bg-white rounded shadow-sm border-t-4 border-indigo-600 min-h-screen">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between p-2 border-b bg-slate-50 gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-md font-bold text-slate-800 uppercase tracking-tighter">👥 User Master</h2>
          <input
            type="text"
            placeholder="Search username, name or role..."
            className="border px-3 py-1 rounded text-xs w-64 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchUsers} className="bg-slate-200 p-1.5 rounded hover:bg-slate-300 text-xs">🔄</button>
          <button
            onClick={openAdd}
            className="bg-indigo-600 text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-indigo-700 shadow-md uppercase"
          >
            + Add User
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="p-1 overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-tight">
            <tr>
              <th className="p-2 w-8">#</th>
              <th className="p-2">Username</th>
              <th className="p-2">Full Name</th>
              <th className="p-2">Role</th>
              <th className="p-2">Branch</th>
              <th className="p-2">Last Login</th>
              <th className="p-2 text-center">Status</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? filtered.map((u, idx) => (
              <tr key={u.id} className="border-b hover:bg-indigo-50/30 transition">
                <td className="p-2 text-slate-400 font-mono">{idx + 1}</td>
                <td className="p-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[9px] font-black flex items-center justify-center uppercase">
                      {(u.username || '?')[0]}
                    </div>
                    <span className="font-bold text-slate-800 uppercase">{u.username}</span>
                  </div>
                </td>
                <td className="p-2 text-slate-600 font-medium">{u.full_name || '-'}</td>
                <td className="p-2">
                  {u.role_name || u.role ? (
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase border ${roleBadgeColor(u.role_name || u.role)}`}>
                      {u.role_name || u.role}
                    </span>
                  ) : <span className="text-slate-400 italic text-[9px]">No role</span>}
                </td>
                <td className="p-2 text-slate-500">{u.branch_name || '-'}</td>
                <td className="p-2 text-slate-400 font-mono text-[10px]">
                  {u.last_login
                    ? new Date(u.last_login).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                    : 'Never'}
                </td>
                <td className="p-2 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    u.is_active == 1 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                  }`}>
                    {u.is_active == 1 ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-2 flex justify-center gap-3">
                  <button onClick={() => openEdit(u)} className="text-blue-600 font-bold hover:underline text-[10px]">Edit</button>
                  <button onClick={() => handleDelete(u.id, u.username)} className="text-red-600 font-bold hover:underline text-[10px]">Delete</button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan="8" className="p-10 text-center text-slate-400 italic">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-3 border-b flex justify-between items-center bg-gradient-to-r from-indigo-600 to-indigo-700">
              <h3 className="font-black text-white text-sm uppercase tracking-wide">
                {formData.id ? '✏️ Edit User' : '👤 Add New User'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-white/70 text-xl font-bold hover:text-white">&times;</button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Username */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Username *</label>
                <input
                  required
                  className="border p-2 rounded text-xs font-bold outline-none focus:border-indigo-500"
                  placeholder="e.g. john_doe"
                  value={formData.username || ''}
                  onChange={e => setFormData({ ...formData, username: e.target.value })}
                  onFocus={handleFocus}
                />
              </div>

              {/* Full Name */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name</label>
                <input
                  className="border p-2 rounded text-xs outline-none focus:border-indigo-500"
                  placeholder="e.g. John Doe"
                  value={formData.full_name || ''}
                  onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                  onFocus={handleFocus}
                />
              </div>

              {/* Password */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Password {formData.id ? <span className="text-slate-400 normal-case font-normal">(leave blank = no change)</span> : '*'}
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required={!formData.id}
                    className="border p-2 rounded text-xs w-full pr-8 outline-none focus:border-indigo-500"
                    placeholder={formData.id ? '••••••••' : 'Enter password'}
                    value={formData.password || ''}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    onFocus={handleFocus}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                  >
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              {/* Role Dropdown */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Role (from Roles Table)</label>
                <select
                  className="border p-2 rounded text-xs font-bold bg-slate-50 outline-none focus:border-indigo-500"
                  value={formData.role_id || ''}
                  onChange={e => handleRoleChange(e.target.value)}
                >
                  <option value="">— Select Role —</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.role_name} {r.description ? `— ${r.description}` : ''}
                    </option>
                  ))}
                </select>
                {/* Show currently assigned role name */}
                {formData.role && (
                  <span className="mt-1 text-[9px] text-indigo-600 font-bold">✓ Assigned: {formData.role}</span>
                )}
              </div>

              {/* Branch Name */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Branch Name</label>
                <input
                  className="border p-2 rounded text-xs outline-none focus:border-indigo-500"
                  placeholder="e.g. Main Branch"
                  value={formData.branch_name || ''}
                  onChange={e => setFormData({ ...formData, branch_name: e.target.value })}
                  onFocus={handleFocus}
                />
              </div>

              {/* Status */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Status</label>
                <select
                  className="border p-2 rounded text-xs font-bold bg-slate-50 outline-none focus:border-indigo-500"
                  value={formData.is_active}
                  onChange={e => setFormData({ ...formData, is_active: parseInt(e.target.value) })}
                >
                  <option value={1}>✅ Active</option>
                  <option value={0}>🚫 Inactive</option>
                </select>
              </div>

            </div>

            {/* Info box */}
            <div className="mx-5 mb-4 p-2 bg-amber-50 border border-amber-200 rounded text-[10px] text-amber-700">
              💡 Selecting a role will assign all permissions defined in the Roles table to this user.
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 flex justify-end gap-2 border-t">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-1.5 rounded text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-indigo-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-indigo-700 transition-all"
              >
                💾 Save User
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}