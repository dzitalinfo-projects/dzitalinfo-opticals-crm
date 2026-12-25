import React, { useState, useEffect  } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
export default function TodayActivityReport() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [from, setFrom]         = useState(today);
  const [to, setTo]             = useState(today);
  const [submitted, setSubmitted] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_activity_report&from=${from}&to=${to}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (!from || !to) return;
    setSubmitted(true);
    fetchData();
  };
useEffect(() => {
  setSubmitted(true);
  fetchData();
}, []);
  const fmt = (v) => Number(v || 0).toFixed(2);

  const { today_sales = [], cleared_dues = [], summary = {} } = data || {};

  const totalCollectedToday =
    Number(summary.total_today_cash         || 0) +
    Number(summary.total_today_online       || 0) +
    Number(summary.total_today_final_cash   || 0) +
    Number(summary.total_today_final_online || 0) +
    Number(summary.total_cleared_cash       || 0) +
    Number(summary.total_cleared_online     || 0);

  const newSalesCollected =
    Number(summary.total_today_cash         || 0) +
    Number(summary.total_today_online       || 0) +
    Number(summary.total_today_final_cash   || 0) +
    Number(summary.total_today_final_online || 0);

  const duesClearedTotal =
    Number(summary.total_cleared_cash   || 0) +
    Number(summary.total_cleared_online || 0);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-teal-600 font-bold text-lg animate-pulse">Loading activity...</div>
    </div>
  );
const exportExcel = () => {
  const salesData = today_sales.map(r => ({
    'Section':        'New Sale',
    'Inv #':          r.invoice_number || r.id,
    'Customer':       r.account_name || '',
    'Mobile':         r.bill_number || '',
    'Total ₹':        r.total_amount || 0,
    'Cash ₹':         r.cash || 0,
    'Online ₹':       r.online_cash || 0,
    'Final Paid ₹':   Number(r.final_cash||0) + Number(r.final_online_cash||0),
    'Mode':           r.online_payment_mode || '',
    'Balance ₹':      r.balance_due || 0,
    'Delivery Date':  r.delivery_date || '',
    'Bill Date':      r.transaction_date || '',
  }));

  const duesData = cleared_dues.map(r => ({
    'Section':        'Due Cleared',
    'Inv #':          r.invoice_number || r.id,
    'Customer':       r.account_name || '',
    'Mobile':         r.bill_number || '',
    'Total ₹':        r.total_amount || 0,
    'Cash ₹':         r.cash || 0,
    'Online ₹':       r.online_cash || 0,
    'Final Paid ₹':   Number(r.final_cash||0) + Number(r.final_online_cash||0),
    'Mode':           r.final_online_payment_mode || '',
    'Balance ₹':      r.balance_due || 0,
    'Delivery Date':  '',
    'Bill Date':      r.transaction_date || '',
  }));

  const ws = XLSX.utils.json_to_sheet([...salesData, ...duesData]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Activity Report');
  XLSX.writeFile(wb, `Activity_Report_${from}_${to}.xlsx`);
};

const exportPDF = () => {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(13);
  doc.text('ACTIVITY REPORT', 14, 14);
  doc.setFontSize(8);
  doc.text(`Period: ${from === to ? from : from + ' to ' + to} | Total Cash-In: Rs.${totalCollectedToday.toFixed(2)}`, 14, 20);

  doc.setFontSize(10);
  doc.text('NEW SALES', 14, 28);
  doc.autoTable({
    startY: 31,
    theme: 'grid',
    styles: { fontSize: 7 },
    headStyles: { fillColor: [30, 58, 138] },
    head: [['Inv #', 'Customer', 'Mobile', 'Total', 'Cash', 'Online', 'Final Paid', 'Mode', 'Balance', 'Delivery']],
    body: today_sales.map(r => [
      '#' + (r.invoice_number || r.id),
      (r.account_name || '').toUpperCase(),
      r.bill_number || '-',
      'Rs.' + Number(r.total_amount||0).toFixed(2),
      Number(r.cash||0) > 0 ? 'Rs.' + Number(r.cash).toFixed(2) : '-',
      Number(r.online_cash||0) > 0 ? 'Rs.' + Number(r.online_cash).toFixed(2) : '-',
      (Number(r.final_cash||0) + Number(r.final_online_cash||0)) > 0
        ? 'Rs.' + (Number(r.final_cash||0) + Number(r.final_online_cash||0)).toFixed(2) : '-',
      r.online_payment_mode || '-',
      Number(r.balance_due||0) > 0.005 ? 'Rs.' + Number(r.balance_due).toFixed(2) : 'Nil',
      r.delivery_date || '-',
    ]),
    foot: [[
      { content: 'Totals', colSpan: 3, styles: { halign: 'right' } },
      'Rs.' + fmt(summary.total_today_sale),
      'Rs.' + fmt(summary.total_today_cash),
      'Rs.' + fmt(summary.total_today_online),
      '', '', '', ''
    ]],
    footStyles: { fillColor: [51, 65, 85], textColor: 255, fontStyle: 'bold' }
  });

  const y2 = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(10);
  doc.text('DUES CLEARED', 14, y2);
  doc.autoTable({
    startY: y2 + 3,
    theme: 'grid',
    styles: { fontSize: 7 },
    headStyles: { fillColor: [180, 83, 9] },
    head: [['Inv #', 'Customer', 'Mobile', 'Bill Date', 'Bill Total', 'Prev Paid', 'Cash Cleared', 'Online Cleared', 'Mode', 'Remaining']],
    body: cleared_dues.map(r => [
      '#' + (r.invoice_number || r.id),
      (r.account_name || '').toUpperCase(),
      r.bill_number || '-',
      r.transaction_date,
      'Rs.' + Number(r.total_amount||0).toFixed(2),
      'Rs.' + (Number(r.cash||0) + Number(r.online_cash||0)).toFixed(2),
      Number(r.final_cash||0) > 0 ? 'Rs.' + Number(r.final_cash).toFixed(2) : '-',
      Number(r.final_online_cash||0) > 0 ? 'Rs.' + Number(r.final_online_cash).toFixed(2) : '-',
      r.final_online_payment_mode || (Number(r.final_cash||0) > 0 ? 'Cash' : '-'),
      Math.abs(Number(r.balance_due||0)) < 0.01 ? 'Settled' : 'Rs.' + Number(r.balance_due).toFixed(2),
    ]),
    foot: [[
      { content: 'Total Cleared', colSpan: 6, styles: { halign: 'right' } },
      'Rs.' + fmt(summary.total_cleared_cash),
      'Rs.' + fmt(summary.total_cleared_online),
      '',
      'Rs.' + fmt(duesClearedTotal),
    ]],
    footStyles: { fillColor: [180, 83, 9], textColor: 255, fontStyle: 'bold' }
  });

  doc.save(`Activity_Report_${from}_${to}.pdf`);
};

const printReport = () => {
  const printContent = `
    <html><head><title>Activity Report</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 10px; margin: 16px; }
      h2 { font-size: 15px; margin-bottom: 2px; }
      h3 { font-size: 12px; margin: 14px 0 4px; }
      .summary { display: flex; gap: 20px; margin-bottom: 10px; }
      .card { background: #f1f5f9; padding: 6px 12px; border-radius: 4px; }
      .card-label { font-size: 9px; color: #64748b; text-transform: uppercase; }
      .card-val { font-size: 13px; font-weight: bold; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
      th { background: #1e293b; color: white; padding: 5px 4px; font-size: 9px; text-align: left; }
      td { padding: 4px; border-bottom: 1px solid #e2e8f0; font-size: 9px; }
      tr:nth-child(even) { background: #f8fafc; }
      tfoot td { background: #334155; color: white; font-weight: bold; padding: 5px 4px; }
      .th-amber { background: #b45309; }
      .tfoot-amber td { background: #b45309; color: white; font-weight: bold; padding: 5px 4px; }
      .text-right { text-align: right; }
      .badge-nil { background:#dcfce7; color:#15803d; padding:1px 4px; border-radius:3px; }
      .badge-due { background:#fee2e2; color:#b91c1c; padding:1px 4px; border-radius:3px; }
    </style></head><body>
    <h2>ACTIVITY REPORT</h2>
    <p>Period: ${from === to ? from : from + ' to ' + to}</p>
    <div class="summary">
      <div class="card"><div class="card-label">New Bills</div><div class="card-val">${summary.total_today_bills || 0}</div></div>
      <div class="card"><div class="card-label">Total Sale</div><div class="card-val">Rs.${fmt(summary.total_today_sale)}</div></div>
      <div class="card"><div class="card-label">Cash Collected</div><div class="card-val">Rs.${fmt(Number(summary.total_today_cash||0)+Number(summary.total_today_final_cash||0))}</div></div>
      <div class="card"><div class="card-label">Online Collected</div><div class="card-val">Rs.${fmt(Number(summary.total_today_online||0)+Number(summary.total_today_final_online||0))}</div></div>
      <div class="card"><div class="card-label">Dues Cleared</div><div class="card-val">Rs.${fmt(duesClearedTotal)}</div></div>
      <div class="card"><div class="card-label">Total Cash-In</div><div class="card-val">Rs.${totalCollectedToday.toFixed(2)}</div></div>
    </div>

    <h3>🛒 NEW SALES (${today_sales.length} bills)</h3>
    <table>
      <thead><tr>
        <th>Inv #</th><th>Customer</th><th>Mobile</th>
        <th class="text-right">Total</th><th class="text-right">Cash</th>
        <th class="text-right">Online</th><th class="text-right">Final Paid</th>
        <th>Mode</th><th class="text-right">Balance</th><th>Delivery</th>
      </tr></thead>
      <tbody>
        ${today_sales.map(r => {
          const balance = Number(r.balance_due||0);
          const finalPaid = Number(r.final_cash||0) + Number(r.final_online_cash||0);
          return `<tr>
            <td>#${r.invoice_number || r.id}</td>
            <td>${(r.account_name||'').toUpperCase()}</td>
            <td>${r.bill_number||'—'}</td>
            <td class="text-right">Rs.${fmt(r.total_amount)}</td>
            <td class="text-right">${Number(r.cash)>0 ? 'Rs.'+fmt(r.cash) : '—'}</td>
            <td class="text-right">${Number(r.online_cash)>0 ? 'Rs.'+fmt(r.online_cash) : '—'}</td>
            <td class="text-right">${finalPaid>0 ? 'Rs.'+fmt(finalPaid) : '—'}</td>
            <td>${r.online_payment_mode||'—'}</td>
            <td class="text-right"><span class="${balance>0.005?'badge-due':'badge-nil'}">${balance>0.005?'Rs.'+fmt(balance):'Nil ✓'}</span></td>
            <td>${r.delivery_date||'—'}</td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot><tr>
        <td colspan="3" class="text-right">Totals</td>
        <td class="text-right">Rs.${fmt(summary.total_today_sale)}</td>
        <td class="text-right">Rs.${fmt(summary.total_today_cash)}</td>
        <td class="text-right">Rs.${fmt(summary.total_today_online)}</td>
        <td colspan="4"></td>
      </tr></tfoot>
    </table>

    <h3>✅ DUES CLEARED (${cleared_dues.length} customers)</h3>
    <table>
      <thead><tr style="background:#b45309">
        <th>Inv #</th><th>Customer</th><th>Mobile</th><th>Bill Date</th>
        <th class="text-right">Bill Total</th><th class="text-right">Prev Paid</th>
        <th class="text-right">Cash Cleared</th><th class="text-right">Online Cleared</th>
        <th>Mode</th><th class="text-right">Remaining</th>
      </tr></thead>
      <tbody>
        ${cleared_dues.map(r => {
          const prevPaid = Number(r.cash||0) + Number(r.online_cash||0);
          const remaining = Number(r.balance_due||0);
          return `<tr>
            <td>#${r.invoice_number||r.id}</td>
            <td>${(r.account_name||'').toUpperCase()}</td>
            <td>${r.bill_number||'—'}</td>
            <td>${r.transaction_date}</td>
            <td class="text-right">Rs.${fmt(r.total_amount)}</td>
            <td class="text-right">Rs.${fmt(prevPaid)}</td>
            <td class="text-right">${Number(r.final_cash||0)>0?'Rs.'+fmt(r.final_cash):'—'}</td>
            <td class="text-right">${Number(r.final_online_cash||0)>0?'Rs.'+fmt(r.final_online_cash):'—'}</td>
            <td>${r.final_online_payment_mode||(Number(r.final_cash||0)>0?'Cash':'—')}</td>
            <td class="text-right">${Math.abs(remaining)<0.01?'<span class="badge-nil">Settled ✓</span>':'Rs.'+fmt(remaining)+' due'}</td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot class="tfoot-amber"><tr>
        <td colspan="6" class="text-right">Total Cleared</td>
        <td class="text-right">Rs.${fmt(summary.total_cleared_cash)}</td>
        <td class="text-right">Rs.${fmt(summary.total_cleared_online)}</td>
        <td colspan="2" class="text-right">Total: Rs.${fmt(duesClearedTotal)}</td>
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
  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-teal-600 min-h-screen">

      {/* Header */}
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
  <div>
    <h2 className="text-xl font-black text-teal-700 uppercase">Activity Report</h2>
    <p className="text-[10px] text-slate-400 mt-0.5">New sales + dues cleared by date range</p>
  </div>
  {submitted && data && (
    <div className="flex gap-2">
      <button onClick={exportExcel}
        className="bg-green-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-green-800 transition">
        Excel 📗
      </button>
      <button onClick={exportPDF}
        className="bg-red-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-red-800 transition">
        PDF 📕
      </button>
      <button onClick={printReport}
        className="bg-slate-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-slate-800 transition">
        Print 🖨️
      </button>
    </div>
  )}
</div>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-end gap-3 mb-6 bg-slate-50 border rounded p-3">
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">From</label>
          <input
            type="date"
                        style={{ backgroundColor: "#c3c6fe", color: "#000", WebkitTextFillColor: "#000" }}
            value={from}
            onChange={e => setFrom(e.target.value)}
            className="border rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">To</label>
          <input
            type="date"
                        style={{ backgroundColor: "#c3c6fe", color: "#000", WebkitTextFillColor: "#000" }}
            value={to}
            onChange={e => setTo(e.target.value)}
            className="border rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>
        <button
          onClick={handleSubmit}
          className="bg-teal-600 text-white px-5 py-1.5 rounded text-xs font-bold hover:bg-teal-700 transition">
          🔍 Show Report
        </button>
        {submitted && data && (
          <button
            onClick={fetchData}
            className="bg-slate-200 text-slate-700 px-4 py-1.5 rounded text-xs font-bold hover:bg-slate-300 transition">
            🔄 Refresh
          </button>
        )}
      </div>

      {/* Placeholder before first submit */}
      {!submitted && (
        <div className="border-2 border-dashed border-slate-200 rounded p-10 text-center text-slate-400 italic text-sm">
          Select a date range and click <strong>Show Report</strong>
        </div>
      )}

      {/* All results — only shown after submit */}
      {submitted && data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[
              { label: 'New Bills',        value: summary.total_today_bills || 0,        prefix: '',  color: 'text-slate-700',  bg: 'bg-slate-100' },
              { label: 'Total Sale',       value: fmt(summary.total_today_sale),          prefix: '₹', color: 'text-green-700',  bg: 'bg-green-50'  },
              { label: 'Cash Collected',   value: fmt(Number(summary.total_today_cash    || 0) + Number(summary.total_today_final_cash   || 0)), prefix: '₹', color: 'text-blue-700',   bg: 'bg-blue-50'   },
              { label: 'Online Collected', value: fmt(Number(summary.total_today_online  || 0) + Number(summary.total_today_final_online || 0)), prefix: '₹', color: 'text-purple-700', bg: 'bg-purple-50' },
              { label: 'Dues Cleared',     value: fmt(duesClearedTotal),                  prefix: '₹', color: 'text-amber-700',  bg: 'bg-amber-50'  },
              { label: 'Due Settlements',  value: summary.cleared_count || 0,            prefix: '',  color: 'text-orange-700', bg: 'bg-orange-50' },
            ].map(c => (
              <div key={c.label} className={`${c.bg} rounded p-3 border`}>
                <p className="text-[10px] font-bold text-slate-500 uppercase">{c.label}</p>
                <p className={`text-lg font-black ${c.color}`}>{c.prefix}{c.value}</p>
              </div>
            ))}
          </div>

          {/* Total cash-in banner */}
          <div className="bg-slate-800 text-white rounded p-3 mb-6 flex flex-wrap justify-between items-center gap-3">
            <div className="text-xs font-bold uppercase text-slate-400">
              Total Cash-In ({from === to ? from : `${from} to ${to}`})
            </div>
            <div className="text-2xl font-black text-green-400">₹{totalCollectedToday.toFixed(2)}</div>
            <div className="text-[10px] text-slate-400">
              New Sales: ₹{fmt(newSalesCollected)}
              &nbsp;+&nbsp;
              Dues Cleared: ₹{fmt(duesClearedTotal)}
            </div>
          </div>

          {/* ── NEW SALES ── */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase">🛒 New Sales</h3>
              <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {today_sales.length} bills
              </span>
            </div>

            {today_sales.length === 0 ? (
              <div className="border rounded p-6 text-center text-slate-400 italic text-xs">
                No sales recorded for this period.
              </div>
            ) : (
              <div className="overflow-x-auto border rounded">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead className="bg-slate-800 text-white uppercase">
                    <tr>
                      <th className="p-2">Inv #</th>
                      <th className="p-2">Customer</th>
                      <th className="p-2">Mobile</th>
                      <th className="p-2 text-right">Total ₹</th>
                      <th className="p-2 text-right">Cash ₹</th>
                      <th className="p-2 text-right">Online ₹</th>
                      <th className="p-2 text-right">Final Paid ₹</th>
                      <th className="p-2">Mode</th>
                      <th className="p-2 text-right">Balance ₹</th>
                      <th className="p-2">Delivery</th>
                      <th className="p-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {today_sales.map((r, idx) => {
                      const balance   = Number(r.balance_due     || 0);
                      const finalPaid = Number(r.final_cash      || 0) + Number(r.final_online_cash || 0);
                      const finalMode = r.final_online_payment_mode || (Number(r.final_cash) > 0 ? 'Cash' : '');
                      return (
                        <tr key={r.id}
                          className={`border-b hover:bg-teal-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                          <td className="p-2 font-mono font-bold text-teal-700">#{r.invoice_number || r.id}</td>
                          <td className="p-2 font-bold uppercase text-slate-700">{r.account_name}</td>
                          <td className="p-2 font-mono text-slate-500">{r.bill_number || '—'}</td>
                          <td className="p-2 text-right font-black text-slate-700">₹{fmt(r.total_amount)}</td>
                          <td className="p-2 text-right">
                            {Number(r.cash) > 0
                              ? <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(r.cash)}</span>
                              : '—'}
                          </td>
                          <td className="p-2 text-right">
                            {Number(r.online_cash) > 0
                              ? <span className="bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(r.online_cash)}</span>
                              : '—'}
                          </td>
                          <td className="p-2 text-right">
                            {finalPaid > 0
                              ? <div>
                                  <span className="bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(finalPaid)}</span>
                                  {finalMode && <div className="text-[9px] text-slate-400 mt-0.5">{finalMode}</div>}
                                </div>
                              : '—'}
                          </td>
                          <td className="p-2 text-slate-400 text-[10px]">{r.online_payment_mode || '—'}</td>
                          <td className="p-2 text-right">
                            {balance > 0.005
                              ? <span className="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(balance)}</span>
                              : balance < -0.005
                              ? <span className="bg-orange-100 text-orange-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Return ₹{fmt(Math.abs(balance))}</span>
                              : <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Nil ✓</span>}
                          </td>
                          <td className="p-2 text-slate-500 text-[10px]">{r.delivery_date || '—'}</td>
                          <td className="p-2 text-center">
                            <div className="flex gap-1 justify-center">
                              <button onClick={() => navigate(`/print-invoice/${r.id}`)}
                                className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                                Print
                              </button>
                              <button onClick={() => navigate(`/order-panel/${r.id}`)}
                                className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-amber-600 hover:text-white transition">
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-700 text-white text-xs font-black">
                    <tr>
                      <td colSpan="3" className="p-2 text-slate-400 text-[10px] uppercase">Totals</td>
                      <td className="p-2 text-right">₹{fmt(summary.total_today_sale)}</td>
                      <td className="p-2 text-right text-green-300">₹{fmt(summary.total_today_cash)}</td>
                      <td className="p-2 text-right text-blue-300">₹{fmt(summary.total_today_online)}</td>
                      <td colSpan="5" className="p-2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* ── DUES CLEARED ── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase">✅ Dues Cleared</h3>
              <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {cleared_dues.length} customers
              </span>
            </div>

            {cleared_dues.length === 0 ? (
              <div className="border rounded p-6 text-center text-slate-400 italic text-xs">
                No due payments cleared in this period.
              </div>
            ) : (
              <div className="overflow-x-auto border-2 border-amber-300 rounded">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead className="bg-amber-600 text-white uppercase">
                    <tr>
                      <th className="p-2">Inv #</th>
                      <th className="p-2">Customer</th>
                      <th className="p-2">Mobile</th>
                      <th className="p-2">Bill Date</th>
                      <th className="p-2 text-right">Bill Total ₹</th>
                      <th className="p-2 text-right">Prev Paid ₹</th>
                      <th className="p-2 text-right text-amber-200">Cash Cleared ₹</th>
                      <th className="p-2 text-right text-amber-200">Online Cleared ₹</th>
                      <th className="p-2">Mode</th>
                      <th className="p-2 text-right">Remaining ₹</th>
                      <th className="p-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cleared_dues.map((r, idx) => {
                      const prevPaid      = Number(r.cash || 0) + Number(r.online_cash || 0);
                      const clearedCash   = Number(r.final_cash || 0);
                      const clearedOnline = Number(r.final_online_cash || 0);
                      const remaining     = Number(r.balance_due || 0);
                      return (
                        <tr key={r.id}
                          className={`border-b hover:bg-amber-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-amber-50/30'}`}>
                          <td className="p-2 font-mono font-bold text-amber-700">#{r.invoice_number || r.id}</td>
                          <td className="p-2 font-bold uppercase text-slate-700">{r.account_name}</td>
                          <td className="p-2 font-mono text-slate-500">{r.bill_number || '—'}</td>
                          <td className="p-2 text-slate-500 text-[10px]">{r.transaction_date}</td>
                          <td className="p-2 text-right font-black text-slate-700">₹{fmt(r.total_amount)}</td>
                          <td className="p-2 text-right text-green-600 font-bold">₹{fmt(prevPaid)}</td>
                          <td className="p-2 text-right">
                            {clearedCash > 0
                              ? <span className="bg-green-100 text-green-800 font-black px-2 py-0.5 rounded text-[11px]">₹{fmt(clearedCash)}</span>
                              : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="p-2 text-right">
                            {clearedOnline > 0
                              ? <span className="bg-blue-100 text-blue-800 font-black px-2 py-0.5 rounded text-[11px]">₹{fmt(clearedOnline)}</span>
                              : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="p-2 text-slate-400 text-[10px]">
                            {r.final_online_payment_mode || (clearedCash > 0 ? 'Cash' : '—')}
                          </td>
                          <td className="p-2 text-right">
                            {Math.abs(remaining) < 0.01
                              ? <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Fully Settled ✓</span>
                              : remaining > 0
                              ? <span className="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(remaining)} still due</span>
                              : <span className="bg-orange-100 text-orange-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Return ₹{fmt(Math.abs(remaining))}</span>}
                          </td>
                          <td className="p-2 text-center">
                            <button onClick={() => navigate(`/print-invoice/${r.id}`)}
                              className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                              Print
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-amber-700 text-white text-xs font-black">
                    <tr>
                      <td colSpan="6" className="p-2 text-amber-200 text-[10px] uppercase">Total Cleared</td>
                      <td className="p-2 text-right text-green-300">₹{fmt(summary.total_cleared_cash)}</td>
                      <td className="p-2 text-right text-blue-300">₹{fmt(summary.total_cleared_online)}</td>
                      <td colSpan="3" className="p-2 text-right text-amber-200">
                        Total: ₹{fmt(duesClearedTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}

    </div>
  );
}