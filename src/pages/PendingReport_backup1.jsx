import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import API_BASE_URL from '../config';

export default function PendingReport() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().split('T')[0];

  const [dates, setDates] = useState({ from: today, to: today });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}api?action=get_pending_report&from=${dates.from}&to=${dates.to}&type=${type}&customer=${search}`
      );
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = records.filter(r =>
    (r.account_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.bill_number  || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.invoice_number || '').toLowerCase().includes(search.toLowerCase())
  );

  // Summary cards
  const totalDue       = filtered.reduce((s, r) => s + parseFloat(r.balance_due  || 0), 0);
  const totalSale      = filtered.reduce((s, r) => s + parseFloat(r.total_amount || 0), 0);
  const overdueCount   = filtered.filter(r => r.delivery_status === 'Overdue').length;
  const todayCount     = filtered.filter(r => r.delivery_status === 'Today').length;
  const payPendCount   = filtered.filter(r => parseFloat(r.balance_due || 0) > 0).length;

  const exportExcel = () => {
    const rows = filtered.map(r => ({
      'Invoice':        r.invoice_number || r.id,
      'Date':           r.transaction_date,
      'Customer':       r.account_name,
      'Mobile':         r.bill_number,
      'Total':          r.total_amount,
      'Cash':           r.cash,
      'Online':         r.online_cash,
      'Balance Due':    r.balance_due,
      'Delivery Date':  r.delivery_date,
      'Delivery Status':r.delivery_status,
      'Days Since Sale':r.days_since_sale,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pending');
    XLSX.writeFile(wb, `Pending_Report_${today}.xlsx`);
  };

  const deliveryBadge = (status) => {
    if (status === 'Overdue')
      return <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-[10px] font-bold">⚠ OVERDUE</span>;
    if (status === 'Today')
      return <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full text-[10px] font-bold">✅ TODAY</span>;
    if (status === 'No Delivery Date')
      return <span className="bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full text-[10px]">—</span>;
    return <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
  };

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-md border-t-4 border-orange-500 min-h-screen">

      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Pending Report</h2>
          <p className="text-xs text-slate-400 mt-0.5">Pending Payments & Pending Deliveries</p>
        </div>
        <button
          onClick={exportExcel}
          className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition"
        >
          Excel 📗
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6 text-[15px]">
        {[
          { label: 'Total Records',    value: filtered.length,            color: 'border-slate-400',  text: 'text-slate-700' },
          { label: 'Balance Due ₹',    value: `₹${totalDue.toFixed(0)}`,  color: 'border-red-400',    text: 'text-red-700'   },
          { label: 'Payment Pending',  value: payPendCount,               color: 'border-orange-400', text: 'text-orange-700'},
          { label: 'Delivery Today',   value: todayCount,                 color: 'border-green-400',  text: 'text-green-700' },
          { label: 'Overdue Delivery', value: overdueCount,               color: 'border-rose-500',   text: 'text-rose-700'  },
        ].map(card => (
          <div key={card.label} className={`bg-slate-50 border-l-4 ${card.color} rounded-lg p-3 shadow-sm`}>
            <div className={`text-xl font-black ${card.text}`}>{card.value}</div>
            <div className="text-[10px] text-slate-500 uppercase font-semibold mt-0.5">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-6 bg-slate-50 p-4 rounded-lg border">
        <div className="flex flex-col">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</label>
          <input type="date" className="border p-2 rounded text-sm"
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={dates.from} onChange={e => setDates({ ...dates, from: e.target.value })} />
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</label>
          <input type="date" className="border p-2 rounded text-sm"
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={dates.to} onChange={e => setDates({ ...dates, to: e.target.value })} />
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Report Type</label>
          <select className="border p-2 rounded text-sm bg-white"
            value={type} onChange={e => setType(e.target.value)}>
            <option value="all">All Pending</option>
            <option value="pending_payment">Payment Pending Only</option>
            <option value="pending_delivery">Delivery Pending Only</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Search</label>
          <input type="text" placeholder="Name / Mobile / Invoice..."
            className="border p-2 rounded text-sm"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={fetchData} disabled={loading}
          className="mt-auto bg-orange-500 text-white px-6 py-2 rounded font-bold hover:bg-orange-600 transition h-[38px] disabled:opacity-50 text-sm">
          {loading ? 'Loading...' : '🔍 Search'}
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-800 text-white text-[15px] uppercase">
              <th className="p-3">#</th>
              <th className="p-3">Invoice</th>
              <th className="p-3">Date</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Mobile</th>
              <th className="p-3 text-right">Total ₹</th>
              <th className="p-3 text-right">Paid ₹</th>
              <th className="p-3 text-right text-red-300">Balance ₹</th>
              <th className="p-3">Delivery Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="11" className="p-10 text-center text-blue-600 font-bold">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="11" className="p-10 text-center text-slate-400 italic">No pending records found.</td></tr>
            ) : (
              filtered.map((r, i) => {
                const balDue   = parseFloat(r.balance_due  || 0);
                const paid     = parseFloat(r.cash || 0) + parseFloat(r.online_cash || 0);
                const isOverdue = r.delivery_status === 'Overdue';
                const isToday   = r.delivery_status === 'Today';
                return (
                  <tr key={r.id}
                    className={`border-b transition text-xs
                      ${isOverdue ? 'bg-red-50 hover:bg-red-100' :
                        isToday   ? 'bg-green-50 hover:bg-green-100' :
                                    'hover:bg-slate-50'}`}>
                    <td className="p-3 text-slate-400">{i + 1}</td>
                    <td className="p-3 font-bold text-blue-700">
                      {r.invoice_number || `#${r.id}`}
                    </td>
                    <td className="p-3 text-slate-600">{r.transaction_date}</td>
                    <td className="p-3 font-bold text-slate-800 uppercase">{r.account_name || 'Guest'}</td>
                    <td className="p-3 text-slate-600">{r.bill_number || '—'}</td>
                    <td className="p-3 text-right font-bold text-slate-700">
                      ₹{parseFloat(r.total_amount || 0).toFixed(0)}
                    </td>
                    <td className="p-3 text-right text-green-700 font-semibold">
                      ₹{paid.toFixed(0)}
                    </td>
                    <td className="p-3 text-right font-black">
                      {balDue > 0
                        ? <span className="text-red-600">₹{balDue.toFixed(0)}</span>
                        : <span className="text-green-500 text-[10px]">PAID ✓</span>
                      }
                    </td>
                    <td className="p-3 text-slate-600">
                      {r.delivery_date && r.delivery_date !== '0000-00-00'
                        ? r.delivery_date : '—'}
                    </td>
                    <td className="p-3">{deliveryBadge(r.delivery_status)}</td>
                    <td className="p-3">
                      <div className="flex gap-1 justify-center">
                        <button
                          onClick={() => navigate(`/print-invoice/${r.id}`)}
                          className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                          Print
                        </button>
                        <button
                          onClick={() => navigate(`/order-panel/${r.id}`)}
                          className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-amber-600 hover:text-white transition">
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {/* Footer Totals */}
          {filtered.length > 0 && (
            <tfoot className="bg-slate-100 border-t-2 font-bold text-xs">
              <tr>
                <td colSpan="5" className="p-3 text-right text-slate-500 uppercase">Totals:</td>
                <td className="p-3 text-right text-slate-800">
                  ₹{totalSale.toFixed(0)}
                </td>
                <td className="p-3 text-right text-green-700">
                  ₹{filtered.reduce((s, r) =>
                    s + parseFloat(r.cash || 0) + parseFloat(r.online_cash || 0), 0).toFixed(0)}
                </td>
                <td className="p-3 text-right text-red-700">
                  ₹{totalDue.toFixed(0)}
                </td>
                <td colSpan="3"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}