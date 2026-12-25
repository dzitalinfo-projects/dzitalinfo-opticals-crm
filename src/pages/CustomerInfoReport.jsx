import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import axios from 'axios';
import API_BASE_URL from '../config';

const rv = (v) => (v && v !== '' && v !== '0' && v !== '0000-00-00') ? v : '—';
const fmt = (n) => parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmt2 = (n) => parseFloat(n || 0).toFixed(2);
const isValid = (v) => v && v !== '' && v !== '0' && v !== '0000-00-00' && v !== '0000-00-00 00:00:00' && v !== '0';

const TYPE_STYLES = {
  'Lens':         { bg: '#EDE9FE', color: '#5B21B6', dot: '#7C3AED' },
  'Frame':        { bg: '#DBEAFE', color: '#1E40AF', dot: '#3B82F6' },
  'Contact Lens': { bg: '#FCE7F3', color: '#9D174D', dot: '#EC4899' },
  'Sunglasses':   { bg: '#FEF3C7', color: '#92400E', dot: '#F59E0B' },
};
const getTypeBadge = (t) => TYPE_STYLES[t] || { bg: '#F3F4F6', color: '#374151', dot: '#9CA3AF' };

export default function CustomerInfoReport() {
  const [search, setSearch]   = useState({ name: '', mobile: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [data, setData]       = useState(null);
  const [activeTab, setActiveTab] = useState('profile');

  const fetchReport = async () => {
    if (!search.name.trim() && !search.mobile.trim()) {
      setError('Please enter a name or mobile number.');
      return;
    }
    setError(''); setLoading(true); setData(null);
    try {
      const params = new URLSearchParams({
        action: 'get_customer_info_report',
        name: search.name,
        mobile: search.mobile
      });
      const url = `${API_BASE_URL}api.php?${params}`;
      const res = await axios.get(url);
      const json = res.data;
      if (json.status === 'not_found' || json.status === 'error') {
        setError(json.message || 'No customer found.');
      } else {
        setData(json);
        setActiveTab('profile');
      }
    } catch {
      setError('Failed to connect. Check API connection.');
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.accounts.map(a => ({
      ID: a.id, Name: a.name, Mobile: a.mobile, Email: a.email || '', DOB: a.date_of_birth || '',
      Age: a.age || '', Address: a.address || '', GST: a.gst_number || '', Type: a.account_type,
    }))), 'Profile');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.sales.map(s => ({
      Invoice: s.invoice_number || s.id, Date: s.transaction_date, Delivery: s.delivery_date || '',
      Account: s.account_name || '',
      'Total ₹': s.total_amount, 'Cash ₹': s.cash, 'Online ₹': s.online_cash,
      Mode: s.online_payment_mode || '', 'Balance ₹': Math.max(0, parseFloat(s.balance_due || 0)).toFixed(2),
      Doctor: s.refer_name || '',
    }))), 'Transactions');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.items.map(i => ({
      Invoice: i.invoice_number || i.transaction_id, Date: i.transaction_date, Product: i.name,
      Code: i.product_code, Type: i.product_type, Brand: i.brand || '', Qty: i.quantity,
      'Sale Price': i.sale_price, 'Line Total': (parseFloat(i.sale_price || 0) * Math.abs(parseFloat(i.quantity || 0))).toFixed(2),
    }))), 'Items');
    XLSX.writeFile(wb, `Customer_${(data.accounts[0]?.name || 'Report').replace(/\s+/g, '_')}.xlsx`);
  };

  const TABS = [
    { key: 'profile', label: 'Profile',       icon: '👤' },
    { key: 'sales',   label: 'Transactions',  icon: '🧾' },
    { key: 'items',   label: 'Items Bought',  icon: '📦' },
    { key: 'rx',      label: 'Prescriptions', icon: '👁' },
  ];

  // Derive all unique members linked to this mobile from sales
  const allMembers = data ? [
    ...data.accounts,
    ...(() => {
      const accountNames = data.accounts.map(a => a.name);
      const extras = [];
      const seen = new Set(accountNames);
      data.sales.forEach(s => {
        if (s.account_name && !seen.has(s.account_name)) {
          seen.add(s.account_name);
          extras.push({ id: null, name: s.account_name, fromSales: true });
        }
      });
      return extras;
    })()
  ] : [];

  const SUMMARY = data ? [
    { label: 'Transactions', val: data.summary.total_transactions,            accent: '#6366F1' },
    { label: 'Members',      val: allMembers.length,                          accent: '#8B5CF6' },
    { label: 'Items Bought', val: data.items.length || data.summary.total_items, accent: '#F59E0B' },
    { label: 'Total Sale',   val: `₹${fmt(data.summary.total_sale)}`,         accent: '#10B981' },
    { label: 'Cash Paid',    val: `₹${fmt(data.summary.total_cash)}`,         accent: '#059669' },
    { label: 'Online Paid',  val: `₹${fmt(data.summary.total_online)}`,       accent: '#3B82F6' },
    { label: 'Balance Due',  val: `₹${fmt(data.summary.total_balance_due)}`,  accent: '#EF4444' },
  ] : [];

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif", minHeight: '100vh', background: '#F8F7FF', padding: '24px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Serif+Display:ital@0;1&display=swap');
        * { box-sizing: border-box; }
        .cir-input { width: 100%; padding: 12px 16px; border: 1.5px solid #E5E7EB; border-radius: 10px; font-size: 14px; font-family: inherit; outline: none; background: #fff; color: #111827; transition: border-color .2s, box-shadow .2s; }
        .cir-input:focus { border-color: #6366F1; box-shadow: 0 0 0 3px rgba(99,102,241,.12); }
        .cir-input::placeholder { color: #9CA3AF; }
        .cir-btn-primary { display: flex; align-items: center; gap: 8px; padding: 12px 28px; background: #6366F1; color: #fff; border: none; border-radius: 10px; font-size: 14px; font-weight: 600; font-family: inherit; cursor: pointer; transition: background .2s, transform .1s; white-space: nowrap; }
        .cir-btn-primary:hover { background: #4F46E5; }
        .cir-btn-primary:active { transform: scale(0.98); }
        .cir-btn-primary:disabled { opacity: .5; cursor: not-allowed; }
        .cir-btn-excel { display: flex; align-items: center; gap: 8px; padding: 10px 20px; background: #fff; color: #059669; border: 1.5px solid #059669; border-radius: 10px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; transition: background .2s; }
        .cir-btn-excel:hover { background: #ECFDF5; }
        .cir-tab { padding: 10px 20px; font-size: 13px; font-weight: 500; font-family: inherit; border: none; background: none; cursor: pointer; color: #6B7280; border-bottom: 2px solid transparent; transition: color .2s, border-color .2s; white-space: nowrap; display: flex; align-items: center; gap: 6px; }
        .cir-tab.active { color: #6366F1; border-bottom-color: #6366F1; font-weight: 600; }
        .cir-tab:hover:not(.active) { color: #374151; }
        .cir-tbl th { padding: 10px 12px; text-align: left; font-size: 11px; font-weight: 600; color: #6B7280; text-transform: uppercase; letter-spacing: .06em; white-space: nowrap; background: #F9FAFB; border-bottom: 1px solid #E5E7EB; }
        .cir-tbl td { padding: 10px 12px; font-size: 13px; color: #374151; border-bottom: 1px solid #F3F4F6; vertical-align: middle; }
        .cir-tbl tr:hover td { background: #F5F3FF; }
        .cir-tbl tr:last-child td { border-bottom: none; }
        .cir-tbl tfoot td { background: #F3F4F6; font-weight: 600; font-size: 12px; border-top: 1px solid #E5E7EB; }
        .cir-rx-th { padding: 7px 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #6B7280; background: #F9FAFB; border: 1px solid #E5E7EB; text-align: center; }
        .cir-rx-th:first-child { text-align: left; }
        .cir-rx-td { padding: 8px 10px; font-size: 13px; color: #374151; border: 1px solid #E5E7EB; text-align: center; }
        .cir-rx-td:first-child { text-align: left; font-weight: 600; }
        .print-btn { padding: 4px 12px; font-size: 11px; font-weight: 600; color: #6366F1; border: 1px solid #C7D2FE; background: #EEF2FF; border-radius: 6px; cursor: pointer; font-family: inherit; transition: background .15s; }
        .print-btn:hover { background: #E0E7FF; }
        .spin { animation: spin .7s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .fade-in { animation: fadeIn .35s ease; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .member-row:hover { background: #F5F3FF; border-radius: 10px; }
      `}</style>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 26, fontFamily: "'DM Serif Display', serif", color: '#1F1135', letterSpacing: '-.5px' }}>
            Customer Information
          </div>
          <div style={{ fontSize: 14, color: '#6B7280', marginTop: 4 }}>
            Complete history — prescriptions, purchases &amp; payments
          </div>
        </div>
        {data && (
          <button className="cir-btn-excel" onClick={exportExcel}>
            ⬇ Export Excel
          </button>
        )}
      </div>

      {/* ── Search Card ── */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', padding: 24, marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Customer Name</label>
            <input className="cir-input" placeholder="Enter customer name..." value={search.name}
              onChange={e => setSearch(p => ({ ...p, name: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && fetchReport()} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Mobile Number</label>
            <input className="cir-input" placeholder="Enter mobile number..." value={search.mobile}
              onChange={e => setSearch(p => ({ ...p, mobile: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && fetchReport()} />
          </div>
          <button className="cir-btn-primary" onClick={fetchReport} disabled={loading}>
            {loading ? <span className="spin">⟳</span> : '🔍'}
            {loading ? 'Searching...' : 'Search Customer'}
          </button>
        </div>
        {error && (
          <div style={{ marginTop: 12, padding: '10px 14px', background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: 8, fontSize: 13 }}>
            ⚠ {error}
          </div>
        )}
      </div>

      {/* ── Results ── */}
      {data && (
        <div className="fade-in">

          {/* Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, marginBottom: 20 }}>
            {SUMMARY.map(s => (
              <div key={s.label} style={{ background: '#fff', borderRadius: 12, border: '1px solid #E5E7EB', padding: '14px 16px', boxShadow: '0 1px 2px rgba(0,0,0,.04)', borderTop: `3px solid ${s.accent}` }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: s.accent, fontFamily: "'DM Serif Display', serif" }}>{s.val}</div>
                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: 20, background: '#fff', borderRadius: '12px 12px 0 0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            {TABS.map(t => (
              <button key={t.key} className={`cir-tab${activeTab === t.key ? ' active' : ''}`} onClick={() => setActiveTab(t.key)}>
                {t.icon} {t.label}
                {t.key === 'sales' && <span style={{ background: '#EEF2FF', color: '#6366F1', borderRadius: 20, padding: '1px 7px', fontSize: 10, fontWeight: 700, marginLeft: 4 }}>{data.sales.length}</span>}
                {t.key === 'items' && <span style={{ background: '#EEF2FF', color: '#6366F1', borderRadius: 20, padding: '1px 7px', fontSize: 10, fontWeight: 700, marginLeft: 4 }}>{data.items.length}</span>}
              </button>
            ))}
          </div>

          {/* ── Profile Tab ── */}
          {activeTab === 'profile' && (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>

    {/* Build unified member list from accounts + sales names */}
    {(() => {
      // Start with registered accounts
      const members = data.accounts.map(a => ({
        id: a.id,
        name: a.name,
        mobile: a.mobile,
        email: a.email,
        date_of_birth: a.date_of_birth,
        age: a.age,
        address: a.address,
        gst_number: a.gst_number,
        created_at: a.created_at,
        account_type: a.account_type,
        isRegistered: true,
      }));

      // Add extra names found only in sales
      const knownNames = new Set(members.map(m => m.name));
      data.sales.forEach(s => {
        if (s.account_name && !knownNames.has(s.account_name)) {
          knownNames.add(s.account_name);
          members.push({
            id: null,
            name: s.account_name,
            mobile: s.bill_number || data.accounts[0]?.mobile,
            isRegistered: false,
          });
        }
      });

      return members.map(acc => {
        const initials = (acc.name || 'C').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
        const txCount  = data.sales.filter(s => s.account_name === acc.name).length;
        const txTotal  = data.sales.filter(s => s.account_name === acc.name).reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);

        return (
          <div key={acc.id || acc.name} style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}>
            {/* Header gradient — purple for registered, soft violet for linked */}
            <div style={{ background: acc.isRegistered ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' : 'linear-gradient(135deg, #A78BFA 0%, #C084FC 100%)', padding: '20px 20px 40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ background: 'rgba(255,255,255,.2)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20 }}>
                  {acc.id ? `#${acc.id}` : 'Linked'}
                </span>
                <span style={{ background: 'rgba(255,255,255,.2)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20 }}>
                  {acc.isRegistered ? acc.account_type : 'Family Member'}
                </span>
              </div>
            </div>

            <div style={{ padding: '0 20px 20px', marginTop: -30 }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#fff', border: '3px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: acc.isRegistered ? '#6366F1' : '#9333EA', boxShadow: '0 4px 12px rgba(99,102,241,.25)', marginBottom: 12 }}>
                {initials}
              </div>

              <div style={{ fontSize: 18, fontWeight: 700, color: '#111827', fontFamily: "'DM Serif Display', serif" }}>{acc.name}</div>
              <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 12 }}>{acc.mobile || '—'}</div>

              {/* Transaction summary pills */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <span style={{ background: '#EEF2FF', color: '#4338CA', padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                  {txCount} bill{txCount !== 1 ? 's' : ''}
                </span>
                <span style={{ background: '#ECFDF5', color: '#065F46', padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                  ₹{fmt(txTotal)}
                </span>
              </div>

              {/* Only show extra fields for registered accounts */}
              {acc.isRegistered && [
                ['📧', 'Email',        isValid(acc.email) ? acc.email : null],
                ['🎂', 'Birthday',     isValid(acc.date_of_birth) ? acc.date_of_birth : null],
                ['🎂', 'Age',          isValid(acc.age) && acc.age !== '0' ? acc.age + ' years' : null],
                ['🏠', 'Address',      isValid(acc.address) ? acc.address : null],
                ['🏷', 'GST No.',      isValid(acc.gst_number) ? acc.gst_number : null],
                ['📅', 'Member since', isValid(acc.created_at) ? acc.created_at : null],
              ].map(([icon, label, val]) => val ? (
                <div key={label} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid #F3F4F6', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 14, marginTop: 1 }}>{icon}</span>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</div>
                    <div style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>{val}</div>
                  </div>
                </div>
              ) : null)}

              {/* For linked members, show their transactions inline */}
              {!acc.isRegistered && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Transactions</div>
                  {data.sales.filter(s => s.account_name === acc.name).map(s => (
                    <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F3F4F6', fontSize: 12 }}>
                      <span style={{ color: '#6B7280' }}>{s.transaction_date}</span>
                      <span style={{ fontWeight: 600, color: '#059669' }}>₹{fmt2(s.total_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      });
    })()}
  </div>
)}

          {/* ── Transactions Tab ── */}
          {activeTab === 'sales' && (
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="cir-tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      {['#','Account','Invoice','Date','Delivery','Total ₹','Cash ₹','Online ₹','Mode','Balance','Doctor',''].map(h => (
                        <th key={h} style={{ textAlign: ['Total ₹','Cash ₹','Online ₹','Balance'].includes(h) ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.sales.length === 0 ? (
                      <tr><td colSpan="12" style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>No transactions found</td></tr>
                    ) : data.sales.map((s, i) => {
                      const bal = Math.max(0, parseFloat(s.balance_due || 0));
                      const inv = s.invoice_number || `#${s.id}`;
                      const del = s.delivery_date && s.delivery_date !== '0000-00-00' ? s.delivery_date : '—';
                      // Highlight rows for non-primary account members
                      const isPrimary = data.accounts.some(a => a.name === s.account_name);
                      return (
                        <tr key={s.id}>
                          <td style={{ color: '#9CA3AF', fontSize: 12 }}>{i + 1}</td>
                          <td>
                            <span style={{
                              background: isPrimary ? '#EEF2FF' : '#F3E8FF',
                              color: isPrimary ? '#4338CA' : '#7C3AED',
                              padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700
                            }}>
                              {s.account_name || '—'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, color: '#6366F1' }}>{inv}</td>
                          <td style={{ whiteSpace: 'nowrap', color: '#4B5563' }}>{s.transaction_date}</td>
                          <td style={{ whiteSpace: 'nowrap', color: del === '—' ? '#D1D5DB' : '#4B5563' }}>{del}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: '#111827' }}>₹{fmt2(s.total_amount)}</td>
                          <td style={{ textAlign: 'right', color: '#059669', fontWeight: 600 }}>{parseFloat(s.cash) > 0 ? `₹${fmt2(s.cash)}` : <span style={{ color: '#D1D5DB' }}>—</span>}</td>
                          <td style={{ textAlign: 'right', color: '#3B82F6', fontWeight: 600 }}>{parseFloat(s.online_cash) > 0 ? `₹${fmt2(s.online_cash)}` : <span style={{ color: '#D1D5DB' }}>—</span>}</td>
                          <td style={{ fontSize: 11, color: '#6B7280' }}>{s.online_payment_mode || '—'}</td>
                          <td style={{ textAlign: 'right' }}>
                            {bal > 0
                              ? <span style={{ background: '#FEF2F2', color: '#B91C1C', padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>₹{fmt2(bal)}</span>
                              : <span style={{ background: '#ECFDF5', color: '#059669', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>✓ Paid</span>}
                          </td>
                          <td style={{ fontSize: 12, color: '#7C3AED', fontWeight: 500 }}>{s.refer_name ? `Dr. ${s.refer_name}` : '—'}</td>
                          <td><button className="print-btn">🖨 Print</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {data.sales.length > 0 && (
                    <tfoot>
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'right', color: '#9CA3AF', textTransform: 'uppercase', fontSize: 11, letterSpacing: '.06em' }}>Totals</td>
                        <td style={{ textAlign: 'right', color: '#111827' }}>₹{fmt2(data.summary.total_sale)}</td>
                        <td style={{ textAlign: 'right', color: '#059669' }}>₹{fmt2(data.summary.total_cash)}</td>
                        <td style={{ textAlign: 'right', color: '#3B82F6' }}>₹{fmt2(data.summary.total_online)}</td>
                        <td colSpan="2" style={{ textAlign: 'right', color: '#B91C1C' }}>₹{fmt2(data.summary.total_balance_due)}</td>
                        <td colSpan="2" />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* ── Items Tab ── */}
          {activeTab === 'items' && (
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="cir-tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      {['#','Invoice','Date','Account','Product','Code','Type','Brand','Lens / Index','Color','Qty','Price ₹','Total ₹'].map(h => (
                        <th key={h} style={{ textAlign: ['Qty','Price ₹','Total ₹'].includes(h) ? 'right' : 'left' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.length === 0 ? (
                      <tr><td colSpan="13" style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>No items found</td></tr>
                    ) : data.items.map((it, i) => {
                      const lineTotal = parseFloat(it.sale_price || 0) * Math.abs(parseFloat(it.quantity || 0));
                      const badge = getTypeBadge(it.product_type);
                      const isPrimary = data.accounts.some(a => a.name === it.account_name);
                      return (
                        <tr key={it.id}>
                          <td style={{ color: '#9CA3AF', fontSize: 12 }}>{i + 1}</td>
                          <td style={{ fontWeight: 700, color: '#6366F1', whiteSpace: 'nowrap' }}>#{it.invoice_number || it.transaction_id}</td>
                          <td style={{ whiteSpace: 'nowrap', color: '#6B7280', fontSize: 12 }}>{it.transaction_date}</td>
                          <td>
                            {it.account_name && (
                              <span style={{
                                background: isPrimary ? '#EEF2FF' : '#F3E8FF',
                                color: isPrimary ? '#4338CA' : '#7C3AED',
                                padding: '2px 7px', borderRadius: 6, fontSize: 11, fontWeight: 700
                              }}>{it.account_name}</span>
                            )}
                          </td>
                          <td style={{ fontWeight: 700, color: '#111827', maxWidth: 160 }}>{it.name || <span style={{ color: '#D1D5DB' }}>—</span>}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#9CA3AF' }}>{it.product_code || '—'}</td>
                          <td>
                            <span style={{ background: badge.bg, color: badge.color, padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ width: 5, height: 5, borderRadius: '50%', background: badge.dot, display: 'inline-block' }} />
                              {it.product_type}
                            </span>
                          </td>
                          <td style={{ color: '#4B5563', fontSize: 12 }}>{it.brand || '—'}</td>
                          <td style={{ fontSize: 12 }}>
                            {it.lens_type && <div style={{ color: '#059669', fontWeight: 600 }}>{it.lens_type}</div>}
                            {it.refractive_index && <div style={{ color: '#9CA3AF', fontSize: 11 }}>{it.refractive_index}</div>}
                            {!it.lens_type && !it.refractive_index && <span style={{ color: '#D1D5DB' }}>—</span>}
                          </td>
                          <td style={{ color: '#6B7280', fontSize: 12 }}>{it.color || '—'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{Math.abs(it.quantity)}</td>
                          <td style={{ textAlign: 'right', color: '#374151', fontWeight: 600 }}>₹{fmt2(it.sale_price)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>₹{fmt2(lineTotal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Rx Tab ── */}
          {activeTab === 'rx' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {data.sales.length === 0 ? (
                <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', padding: 40, textAlign: 'center', color: '#9CA3AF' }}>No prescription data found.</div>
              ) : data.sales.map(s => {
                const txItems = data.items.filter(it => String(it.transaction_id) === String(s.id));
                // const rxItem = txItems.find(it => it.dv_re_sph || it.dv_le_sph || it.nv_re_sph || it.nv_le_sph) || txItems[0];
                const rxItem = txItems.find(it =>
  it.dv_re_sph || it.dv_le_sph || it.dv_re_cyl || it.dv_le_cyl ||
  it.nv_re_sph || it.nv_le_sph || it.add_re_sph || it.add_l_sph
) || txItems[0];
                if (!rxItem) return null;
                const inv = s.invoice_number || `#${s.id}`;
                const isPrimary = data.accounts.some(a => a.name === s.account_name);
                const RxTable = ({ prefix, label }) => (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#6B7280', marginBottom: 8 }}>{label}</div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                        <thead>
                          <tr>
                            {['Eye', 'SPH', 'CYL', 'AXIS', 'PD', 'VA'].map(h => <th key={h} className="cir-rx-th">{h}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="cir-rx-td" style={{ color: '#1D4ED8' }}>RE (Right)</td>
                            {['sph','cyl','axis','pd','va'].map(f => <td key={f} className="cir-rx-td">{rv(rxItem[`${prefix}_re_${f}`])}</td>)}
                          </tr>
                          <tr>
                            <td className="cir-rx-td" style={{ color: '#065F46' }}>LE (Left)</td>
                            {['sph','cyl','axis','pd','va'].map(f => <td key={f} className="cir-rx-td">{rv(rxItem[`${prefix}_le_${f}`])}</td>)}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
                return (
                  <div key={s.id} style={{ background: '#fff', borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.05)' }}>
                    <div style={{ background: 'linear-gradient(90deg, #EEF2FF 0%, #F5F3FF 100%)', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E7EB', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontWeight: 700, color: '#4338CA', fontSize: 14 }}>Invoice {inv}</span>
                        <span style={{ color: '#6B7280', fontSize: 13 }}>{s.transaction_date}</span>
                        {s.account_name && (
                          <span style={{
                            background: isPrimary ? '#EEF2FF' : '#F3E8FF',
                            color: isPrimary ? '#4338CA' : '#7C3AED',
                            padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700
                          }}>👤 {s.account_name}</span>
                        )}
                      </div>
                      {s.refer_name && (
                        <span style={{ background: '#ECFDF5', color: '#065F46', border: '1px solid #A7F3D0', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                          🩺 Dr. {s.refer_name}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 20 }}>
                      <RxTable prefix="dv" label="Distance Vision (DV)" />
                      <RxTable prefix="nv" label="Near Vision (NV)" />
                      {(rxItem.add_re_sph || rxItem.add_l_sph) && isValid(rxItem.add_re_sph) && (
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#6B7280', marginBottom: 8 }}>Add Power</div>
                          <div style={{ display: 'flex', gap: 24, fontSize: 13 }}>
                            <span><strong style={{ color: '#1D4ED8' }}>RE ADD:</strong> {rv(rxItem.add_re_sph)}</span>
                            <span><strong style={{ color: '#065F46' }}>LE ADD:</strong> {rv(rxItem.add_l_sph)}</span>
                          </div>
                        </div>
                      )}
                      {txItems.length > 0 && (
                        <div style={{ marginTop: 12, padding: '12px 14px', background: '#FAFAFA', borderRadius: 10, border: '1px solid #F3F4F6' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#9CA3AF', marginBottom: 8 }}>Products in this order</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {txItems.map(it => {
                              const b = getTypeBadge(it.product_type);
                              return (
                                <span key={it.id} style={{ background: b.bg, color: b.color, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                                  {it.name || it.product_type}{it.lens_type ? ` · ${it.lens_type}` : ''}{it.refractive_index ? ` (${it.refractive_index})` : ''}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }).filter(Boolean)}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!data && !loading && (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: '#9CA3AF' }}>
          <div style={{ fontSize: 64, marginBottom: 16, opacity: .3 }}>👤</div>
          <div style={{ fontSize: 18, fontFamily: "'DM Serif Display', serif", color: '#374151', marginBottom: 8 }}>Find a customer</div>
          <div style={{ fontSize: 14, color: '#9CA3AF' }}>Enter a name or mobile number above to load their complete history</div>
        </div>
      )}
    </div>
  );
}