import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import API_BASE_URL from '../config';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable'; 
export default function PendingReport() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [useDateFilter, setUseDateFilter] = useState(false); // ✅ toggle for date filter

  const today = new Date().toISOString().split('T')[0];
  const [dates, setDates] = useState({ from: today, to: today });

  const fetchData = async () => {
    setLoading(true);
    try {
      // ✅ Only send dates if date filter is enabled
      const fromParam = useDateFilter ? dates.from : '';
      const toParam   = useDateFilter ? dates.to   : '';
      const res = await axios.get(
        `${API_BASE_URL}api?action=get_pending_report&from=${fromParam}&to=${toParam}&type=${type}&customer=${search}`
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
    (r.account_name   || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.bill_number    || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.invoice_number || '').toLowerCase().includes(search.toLowerCase())
  );

  // ── Summary ──
  const totalDue     = filtered.reduce((s, r) => s + Math.max(0, parseFloat(r.balance_due  || 0)), 0);
  const totalSale    = filtered.reduce((s, r) => s + parseFloat(r.total_amount || 0), 0);
  // const totalPaid    = filtered.reduce((s, r) => s + parseFloat(r.cash || 0) + parseFloat(r.online_cash || 0), 0);
  // Update totalPaid calculation at the top of component
const totalPaid = filtered.reduce((s, r) =>
  s + parseFloat(r.cash || 0)
    + parseFloat(r.online_cash || 0)
    + parseFloat(r.final_cash || 0)
    + parseFloat(r.final_online_cash || 0), 0);
  const overdueCount = filtered.filter(r => r.delivery_status === 'Overdue').length;
  const todayCount   = filtered.filter(r => r.delivery_status === 'Today').length;
  const payPendCount = filtered.filter(r => parseFloat(r.balance_due || 0) > 0).length;

  const exportExcel = () => {
    const rows = filtered.map(r => ({
      'Invoice':         r.invoice_number || r.id,
      'Date':            r.transaction_date,
      'Customer':        r.account_name,
      'Mobile':          r.bill_number,
      'Total':           r.total_amount,
      'Cash':            r.cash,
      'Online':          r.online_cash,
      'Total Paid':      (parseFloat(r.cash || 0) + parseFloat(r.online_cash || 0)).toFixed(2),
      'Balance Due':     Math.max(0, parseFloat(r.balance_due || 0)).toFixed(2),
      'Delivery Date':   r.delivery_date,
      'Delivery Status': r.delivery_status,
      'Days Since Sale': r.days_since_sale,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pending');
    XLSX.writeFile(wb, `Pending_Report_${today}.xlsx`);
  };
const exportPDF = () => {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(13);
  doc.text('PENDING REPORT', 14, 14);
  doc.setFontSize(8);
  doc.text(
    `Date: ${useDateFilter ? dates.from + ' to ' + dates.to : 'All Dates'} | Type: ${type} | Records: ${filtered.length} | Balance Due: Rs.${totalDue.toFixed(2)}`,
    14, 20
  );

  doc.autoTable({
    startY: 24,
    theme: 'grid',
    styles: { fontSize: 7 },
    headStyles: { fillColor: [30, 58, 138] },
    head: [[
      '#', 'Invoice', 'Date', 'Customer', 'Mobile',
      'Total Rs.', 'Cash Rs.', 'Online Rs.', 'Paid Rs.', 'Final Paid Rs.',
      'Balance Rs.', 'Delivery Date', 'Status'
    ]],
    body: filtered.map((r, i) => {
      const cash        = parseFloat(r.cash            || 0);
      const online      = parseFloat(r.online_cash     || 0);
      const finalCash   = parseFloat(r.final_cash      || 0);
      const finalOnline = parseFloat(r.final_online_cash || 0);
      const paid        = cash + online + finalCash + finalOnline;
      const balDue      = Math.max(0, parseFloat(r.balance_due || 0));
      return [
        i + 1,
        r.invoice_number || '#' + r.id,
        r.transaction_date,
        (r.account_name || 'Guest').toUpperCase(),
        r.bill_number || '-',
        Number(r.total_amount || 0).toFixed(2),
        cash > 0   ? cash.toFixed(2)   : '-',
        online > 0 ? online.toFixed(2) : '-',
        paid > 0   ? paid.toFixed(2)   : '-',
        (finalCash + finalOnline) > 0 ? (finalCash + finalOnline).toFixed(2) : '-',
        balDue > 0 ? balDue.toFixed(2) : 'PAID',
        r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '-',
        r.delivery_status || '-',
      ];
    }),
    foot: [[
      '', { content: `Totals (${filtered.length})`, colSpan: 4, styles: { halign: 'right' } },
      totalSale.toFixed(2),
      filtered.reduce((s, r) => s + parseFloat(r.cash || 0), 0).toFixed(2),
      filtered.reduce((s, r) => s + parseFloat(r.online_cash || 0), 0).toFixed(2),
      totalPaid.toFixed(2),
      '',
      totalDue.toFixed(2),
      '', ''
    ]],
    footStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' }
  });

  doc.save(`Pending_Report_${today}.pdf`);
};

const printReport = () => {
  const printContent = `
    <html><head><title>Pending Report</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 10px; margin: 16px; }
      h2 { font-size: 15px; margin-bottom: 2px; }
      p  { font-size: 10px; color: #64748b; margin-bottom: 10px; }
      .summary { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
      .card { background: #f1f5f9; padding: 6px 12px; border-radius: 4px; min-width: 100px; }
      .card-label { font-size: 9px; color: #64748b; text-transform: uppercase; }
      .card-val { font-size: 13px; font-weight: bold; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1e293b; color: white; padding: 5px 4px; font-size: 9px; text-align: left; }
      td { padding: 4px; border-bottom: 1px solid #e2e8f0; font-size: 9px; vertical-align: top; }
      tr:nth-child(even) { background: #f8fafc; }
      tr.overdue { background: #fff1f2; }
      tr.today-row { background: #f0fdf4; }
      tfoot td { background: #1e293b; color: white; font-weight: bold; padding: 5px 4px; }
      .text-right { text-align: right; }
      .badge-paid { background: #dcfce7; color: #15803d; padding: 1px 4px; border-radius: 3px; font-size: 8px; }
      .badge-due  { background: #fee2e2; color: #b91c1c; padding: 1px 4px; border-radius: 3px; font-size: 8px; font-weight: bold; }
      .badge-overdue { background: #fef2f2; color: #dc2626; padding: 1px 5px; border-radius: 10px; font-size: 8px; font-weight: bold; }
      .badge-today   { background: #dcfce7; color: #16a34a; padding: 1px 5px; border-radius: 10px; font-size: 8px; font-weight: bold; }
      .badge-future  { background: #dbeafe; color: #1d4ed8; padding: 1px 5px; border-radius: 10px; font-size: 8px; }
    </style></head><body>
    <h2>PENDING REPORT</h2>
    <p>
      ${useDateFilter ? 'Period: ' + dates.from + ' to ' + dates.to : 'All Dates'} |
      Type: ${type} | Records: ${filtered.length}
    </p>
    <div class="summary">
      <div class="card"><div class="card-label">Total Records</div><div class="card-val">${filtered.length}</div></div>
      <div class="card"><div class="card-label">Total Sale</div><div class="card-val">Rs.${totalSale.toFixed(2)}</div></div>
      <div class="card"><div class="card-label">Total Paid</div><div class="card-val">Rs.${totalPaid.toFixed(2)}</div></div>
      <div class="card"><div class="card-label">Balance Due</div><div class="card-val" style="color:#dc2626">Rs.${totalDue.toFixed(2)}</div></div>
      <div class="card"><div class="card-label">Delivery Today</div><div class="card-val">${todayCount}</div></div>
      <div class="card"><div class="card-label">Overdue</div><div class="card-val" style="color:#dc2626">${overdueCount}</div></div>
    </div>
    <table>
      <thead><tr>
        <th>#</th><th>Invoice</th><th>Date</th><th>Customer</th><th>Mobile</th>
        <th class="text-right">Total</th><th class="text-right">Cash</th>
        <th class="text-right">Online</th><th class="text-right">Paid</th>
        <th class="text-right">Final Paid</th><th class="text-right">Balance</th>
        <th>Delivery</th><th>Status</th>
      </tr></thead>
      <tbody>
        ${filtered.map((r, i) => {
          const cash        = parseFloat(r.cash            || 0);
          const online      = parseFloat(r.online_cash     || 0);
          const finalCash   = parseFloat(r.final_cash      || 0);
          const finalOnline = parseFloat(r.final_online_cash || 0);
          const paid        = cash + online + finalCash + finalOnline;
          const balDue      = Math.max(0, parseFloat(r.balance_due || 0));
          const isOverdue   = r.delivery_status === 'Overdue';
          const isToday     = r.delivery_status === 'Today';
          const statusBadge = isOverdue
            ? '<span class="badge-overdue">⚠ OVERDUE</span>'
            : isToday
            ? '<span class="badge-today">✅ TODAY</span>'
            : r.delivery_status === 'No Delivery Date'
            ? '—'
            : `<span class="badge-future">${r.delivery_status}</span>`;
          return `<tr class="${isOverdue ? 'overdue' : isToday ? 'today-row' : ''}">
            <td>${i + 1}</td>
            <td>${r.invoice_number || '#' + r.id}</td>
            <td>${r.transaction_date}</td>
            <td>${(r.account_name || 'Guest').toUpperCase()}</td>
            <td>${r.bill_number || '—'}</td>
            <td class="text-right">Rs.${parseFloat(r.total_amount || 0).toFixed(2)}</td>
            <td class="text-right">${cash > 0 ? 'Rs.' + cash.toFixed(2) : '—'}</td>
            <td class="text-right">${online > 0 ? 'Rs.' + online.toFixed(2) + (r.online_payment_mode ? '<br><span style="color:#94a3b8;font-size:8px">'+r.online_payment_mode+'</span>' : '') : '—'}</td>
            <td class="text-right">${paid > 0 ? 'Rs.' + paid.toFixed(2) : '—'}</td>
            <td class="text-right">${(finalCash + finalOnline) > 0 ? 'Rs.' + (finalCash + finalOnline).toFixed(2) + (r.final_payment_date ? '<br><span style="color:#94a3b8;font-size:8px">'+r.final_payment_date+'</span>' : '') : '—'}</td>
            <td class="text-right"><span class="${balDue > 0 ? 'badge-due' : 'badge-paid'}">${balDue > 0 ? 'Rs.' + balDue.toFixed(2) : 'PAID ✓'}</span></td>
            <td>${r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '—'}</td>
            <td>${statusBadge}</td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot><tr>
        <td colspan="5" class="text-right">Totals (${filtered.length} records):</td>
        <td class="text-right">Rs.${totalSale.toFixed(2)}</td>
        <td class="text-right">Rs.${filtered.reduce((s,r)=>s+parseFloat(r.cash||0),0).toFixed(2)}</td>
        <td class="text-right">Rs.${filtered.reduce((s,r)=>s+parseFloat(r.online_cash||0),0).toFixed(2)}</td>
        <td class="text-right">Rs.${totalPaid.toFixed(2)}</td>
        <td></td>
        <td class="text-right">Rs.${totalDue.toFixed(2)}</td>
        <td colspan="2"></td>
      </tr></tfoot>
    </table>
    </body></html>
  `;
  const win = window.open('', '_blank');
  win.document.write(printContent);
  win.document.close();
  win.focus();
  win.print();
  win.close();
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

      {/* ── Header ── */}
      {/* ── Header ── */}
<div className="flex justify-between items-center mb-5">
  <div>
    <h2 className="text-2xl font-black text-slate-800">Pending Report</h2>
    <p className="text-xs text-slate-400 mt-0.5">Pending Payments &amp; Pending Deliveries</p>
  </div>
  <div className="flex gap-2">
    <button onClick={exportExcel}
      className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition">
      Excel 📗
    </button>
    <button onClick={exportPDF}
      className="bg-red-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-red-800 transition">
      PDF 📕
    </button>
    <button onClick={printReport}
      className="bg-slate-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-slate-800 transition">
      Print 🖨️
    </button>
  </div>
</div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Total Records',    value: filtered.length,              color: 'border-slate-400',  text: 'text-slate-700',  bg: 'bg-slate-50'   },
          { label: 'Total Sale ₹',     value: `₹${totalSale.toFixed(0)}`,   color: 'border-blue-400',   text: 'text-blue-700',   bg: 'bg-blue-50'    },
          { label: 'Total Paid ₹',     value: `₹${totalPaid.toFixed(0)}`,   color: 'border-green-400',  text: 'text-green-700',  bg: 'bg-green-50'   },
          { label: 'Balance Due ₹',    value: `₹${totalDue.toFixed(0)}`,    color: 'border-red-400',    text: 'text-red-700',    bg: 'bg-red-50'     },
          { label: 'Delivery Today',   value: todayCount,                   color: 'border-teal-400',   text: 'text-teal-700',   bg: 'bg-teal-50'    },
          { label: 'Overdue Delivery', value: overdueCount,                 color: 'border-rose-500',   text: 'text-rose-700',   bg: 'bg-rose-50'    },
        ].map(card => (
          <div key={card.label} className={`${card.bg} border-l-4 ${card.color} rounded-lg p-3 shadow-sm`}>
            <div className={`text-xl font-black ${card.text}`}>{card.value}</div>
            <div className="text-[10px] text-slate-500 uppercase font-semibold mt-0.5">{card.label}</div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="bg-slate-50 p-4 rounded-lg border mb-6">
        {/* Date filter toggle */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            id="useDateFilter"
            checked={useDateFilter}
            onChange={e => setUseDateFilter(e.target.checked)}
            className="w-4 h-4 accent-orange-500 cursor-pointer"
          />
          <label htmlFor="useDateFilter" className="text-xs font-bold text-slate-600 cursor-pointer select-none">
            Filter by Date Range
          </label>
          {!useDateFilter && (
            <span className="text-[10px] text-orange-600 font-semibold bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
              Showing ALL dates
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* From Date */}
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</label>
            <input
              type="date"
              className={`border p-2 rounded text-sm transition ${!useDateFilter ? 'opacity-40 cursor-not-allowed' : ''}`}
              style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
              value={dates.from}
              disabled={!useDateFilter}
              onChange={e => setDates({ ...dates, from: e.target.value })}
            />
          </div>

          {/* To Date */}
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</label>
            <input
              type="date"
              className={`border p-2 rounded text-sm transition ${!useDateFilter ? 'opacity-40 cursor-not-allowed' : ''}`}
              style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
              value={dates.to}
              disabled={!useDateFilter}
              onChange={e => setDates({ ...dates, to: e.target.value })}
            />
          </div>

          {/* Report Type */}
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Report Type</label>
            <select
              className="border p-2 rounded text-sm bg-white"
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="all">All Pending</option>
              <option value="pending_payment">Payment Pending Only</option>
              <option value="pending_delivery">Delivery Pending Only</option>
            </select>
          </div>

          {/* Search */}
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Search</label>
            <input
              type="text"
              placeholder="Name / Mobile / Invoice..."
              className="border p-2 rounded text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fetchData()}
            />
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="mt-auto bg-orange-500 text-white px-6 py-2 rounded font-bold hover:bg-orange-600 transition h-[38px] disabled:opacity-50 text-sm"
          >
            {loading ? 'Loading...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-800 text-white text-[11px] uppercase">
              <th className="p-3">#</th>
              <th className="p-3">Invoice</th>
              <th className="p-3">Date</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Mobile</th>
              <th className="p-3 text-right">Total ₹</th>
              <th className="p-3 text-right text-green-300">Cash ₹</th>
              <th className="p-3 text-right text-blue-300">Online ₹</th>
              <th className="p-3 text-right text-yellow-300">Paid ₹</th>
              <th className="p-3 text-right text-amber-300">Final Paid ₹</th>
              <th className="p-3 text-right text-red-300">Balance ₹</th>
              <th className="p-3">Delivery Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="13" className="p-10 text-center text-blue-600 font-bold">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="13" className="p-10 text-center text-slate-400 italic">No pending records found.</td></tr>
            ) : (
              filtered.map((r, i) => {
                // ── In the row rendering, update the paid/balance calculation ──
const cash       = parseFloat(r.cash           || 0);
const online     = parseFloat(r.online_cash    || 0);
const finalCash  = parseFloat(r.final_cash     || 0);
const finalOnline= parseFloat(r.final_online_cash || 0);
const paid       = cash + online + finalCash + finalOnline;
const balDue     = Math.max(0, parseFloat(r.balance_due || 0));
                const isOverdue = r.delivery_status === 'Overdue';
                const isToday   = r.delivery_status === 'Today';

                return (
                  <tr key={r.id}
                    className={`border-b transition
                      ${isOverdue ? 'bg-red-50 hover:bg-red-100' :
                        isToday   ? 'bg-green-50 hover:bg-green-100' :
                                    'hover:bg-slate-50'}`}>
                    <td className="p-3 text-slate-400">{i + 1}</td>
                    <td className="p-3 font-bold text-blue-700 whitespace-nowrap">
                      {r.invoice_number || `#${r.id}`}
                    </td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">{r.transaction_date}</td>
                    <td className="p-3 font-bold text-slate-800 uppercase whitespace-nowrap">{r.account_name || 'Guest'}</td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">{r.bill_number || '—'}</td>
                    <td className="p-3 text-right font-bold text-slate-700 whitespace-nowrap">
                      ₹{parseFloat(r.total_amount || 0).toFixed(2)}
                    </td>
                    {/* ✅ Cash column */}
                    <td className="p-3 text-right text-green-700 font-semibold whitespace-nowrap">
                      {cash > 0 ? `₹${cash.toFixed(2)}` : <span className="text-slate-300">—</span>}
                    </td>
                    {/* ✅ Online column */}
                    <td className="p-3 text-right text-blue-700 font-semibold whitespace-nowrap">
  {online > 0
    ? <div>
        <div>₹{online.toFixed(2)}</div>
        {r.online_payment_mode && (
          <div className="text-[9px] text-slate-400">{r.online_payment_mode}</div>
        )}
      </div>
    : <span className="text-slate-300">—</span>}
</td>
                    {/* ✅ Total Paid */}
                    <td className="p-3 text-right font-bold whitespace-nowrap">
                      {paid > 0
                        ? <span className="text-green-700">₹{paid.toFixed(2)}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="p-3 text-right text-amber-700 font-semibold whitespace-nowrap">
  {(finalCash + finalOnline) > 0
    ? <div>
        <div>₹{(finalCash + finalOnline).toFixed(2)}</div>
        <div className="text-[9px] text-slate-400">
          {r.final_payment_date || ''} {r.final_online_payment_mode || (finalCash > 0 ? 'Cash' : '')}
        </div>
      </div>
    : <span className="text-slate-300">—</span>}
</td>
                    {/* ✅ Balance Due */}
                    <td className="p-3 text-right font-black whitespace-nowrap">
                      {balDue > 0
                        ? <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded font-black">
                            ₹{balDue.toFixed(2)}
                          </span>
                        : <span className="text-green-500 text-[10px] bg-green-50 px-2 py-0.5 rounded">PAID ✓</span>
                      }
                    </td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      {r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '—'}
                    </td>
                    <td className="p-3 whitespace-nowrap">{deliveryBadge(r.delivery_status)}</td>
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

          {/* ── Footer Totals ── */}
          {filtered.length > 0 && (
            <tfoot className="bg-slate-800 text-white font-black text-xs sticky bottom-0">
              <tr>
                <td colSpan="5" className="p-3 text-right text-slate-400 uppercase">
                  Totals ({filtered.length} records):
                </td>
                <td className="p-3 text-right">
                  ₹{totalSale.toFixed(2)}
                </td>
                <td className="p-3 text-right text-green-300">
                  ₹{filtered.reduce((s, r) => s + parseFloat(r.cash || 0), 0).toFixed(2)}
                </td>
                <td className="p-3 text-right text-blue-300">
                  ₹{filtered.reduce((s, r) => s + parseFloat(r.online_cash || 0), 0).toFixed(2)}
                </td>
                <td className="p-3 text-right text-yellow-300">
                  ₹{totalPaid.toFixed(2)}
                </td>
                <td></td>
                <td className="p-3 text-right text-red-300">
                  ₹{totalDue.toFixed(2)}
                </td>
                <td colSpan="4"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}