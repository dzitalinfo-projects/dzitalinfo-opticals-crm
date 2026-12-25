import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

const Card = ({ label, value, sub, color, icon, onClick }) => (
  <div
    onClick={onClick}
    className={`rounded-lg p-4 border shadow-sm ${color} ${onClick ? 'cursor-pointer hover:shadow-md transition' : ''}`}
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">{label}</p>
        <p className="text-2xl font-black text-slate-800">{value}</p>
        {sub && <p className="text-[10px] text-slate-500 mt-1">{sub}</p>}
      </div>
      <span className="text-3xl opacity-80">{icon}</span>
    </div>
  </div>
);

export default function Dashboard() {
  const navigate  = useNavigate();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
const todayStr = new Date().toLocaleDateString('en-CA'); // gives YYYY-MM-DD in local time
const [fromDate, setFromDate] = useState(
  new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toLocaleDateString('en-CA')
);
const [toDate, setToDate] = useState(todayStr);
// const [toDate, setToDate]     = useState(new Date().toISOString().split('T')[0]);
const [filtered, setFiltered] = useState(null);
const [fLoading, setFLoading] = useState(false);
const [todayActivity, setTodayActivity] = useState(null);
const [actLoading, setActLoading] = useState(false);
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
  });

  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_dashboard`)
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);
const fetchFiltered = async (from, to) => {
  setFLoading(true);
  try {
    const res = await axios.get(
      `${API_BASE_URL}api?action=get_detailed_sales_report&from=${from}&to=${to}`
    );
    const rows = Array.isArray(res.data) ? res.data : [];
    const dateMap = {};

rows.forEach(r => {
  const dt = r.transaction_date;

  if (!dateMap[dt]) {
    dateMap[dt] = 0;
  }

  dateMap[dt] += Number(r.total_amount || 0);
});

const dateWise = Object.keys(dateMap).map(dt => ({
  transaction_date: dt,
  sale: dateMap[dt]
}));
    const sale         = rows.reduce((s, r) => s + Number(r.total_amount      || 0), 0);
    const cash         = rows.reduce((s, r) => s + Number(r.cash              || 0), 0);
    const online       = rows.reduce((s, r) => s + Number(r.online_cash       || 0), 0);
    const finalCash    = rows.reduce((s, r) => s + Number(r.final_cash        || 0), 0);
    const finalOnline  = rows.reduce((s, r) => s + Number(r.final_online_cash || 0), 0);
    const received     = cash + online + finalCash + finalOnline;
    setFiltered({
      bills:    rows.length,
      sale,
      cash:     cash + finalCash,
      online:   online + finalOnline,
      received,
      pending:  Math.max(0, sale - received),
      dateWise
    });
  } catch (e) { console.error(e); }
  finally { setFLoading(false); }
};
const fetchTodayActivity = async (from = fromDate, to = toDate) => {
  setActLoading(true);

  try {
    const res = await axios.get(
      `${API_BASE_URL}api?action=get_activity_report&from=${from}&to=${to}`
    );

    setTodayActivity(res.data);
  } catch (e) {
    console.error(e);
  } finally {
    setActLoading(false);
  }
};
useEffect(() => {
  fetchTodayActivity(fromDate, toDate);
}, [fromDate, toDate]);
// useEffect(() => { fetchFiltered(fromDate, toDate); fetchTodayActivity(); }, []);
useEffect(() => {
  fetchFiltered(fromDate, toDate);
  fetchTodayActivity(fromDate, toDate);
}, []);
useEffect(() => { fetchFiltered(fromDate, toDate); }, []);
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-bounce">👁️</div>
        <p className="text-slate-500 font-bold uppercase text-sm">Loading Dashboard...</p>
      </div>
    </div>
  );

  if (!data) return (
    <div className="text-center p-10 text-red-500 font-bold">Failed to load dashboard</div>
  );

  const {
    total_sales, total_receivable, total_pending,
    today_sales, month_sales,
    pending_deliveries, today_deliveries,
    total_customers, new_customers,
    month_purchase, bday_today,
    recent_sales, delivery_list, doctor_refs
  } = data;

  const totalSaleAmt  = Number(total_sales?.total        || 0);
  const totalReceived = Number(total_receivable?.total_received || 0);
  const totalCash     = Number(total_receivable?.total_cash    || 0);
  const totalOnline   = Number(total_receivable?.total_online  || 0);
  const pendingCount  = Number(total_pending?.pending_count    || 0);
  const todayTotal    = Number(today_sales?.total              || 0);
  const monthTotal    = Number(month_sales?.total              || 0);

  // ── Monthly pending — includes final payments ──────────────────
  const monthlyPending =
    Number(month_sales?.total        || 0)
    - Number(month_sales?.cash       || 0)
    - Number(month_sales?.online     || 0)
    - Number(month_sales?.final_cash   || 0)
    - Number(month_sales?.final_online || 0);

  const balanceDue = Math.max(0, monthlyPending);

  // ── Monthly received — includes final payments ─────────────────
  const monthlyReceived =
    Number(month_sales?.cash         || 0)
    + Number(month_sales?.online     || 0)
    + Number(month_sales?.final_cash   || 0)
    + Number(month_sales?.final_online || 0);

  const monthlyCash   = Number(month_sales?.cash   || 0) + Number(month_sales?.final_cash   || 0);
  const monthlyOnline = Number(month_sales?.online || 0) + Number(month_sales?.final_online || 0);

  return (
    <div className="bg-slate-50 min-h-screen p-4">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-2">
        <div>
          <h1 className="text-2xl font-black text-slate-800 uppercase">Dashboard</h1>
          <p className="text-xs text-slate-400 mt-0.5">{today}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/order-panel')}
            className="bg-green-600 text-white px-4 py-2 rounded font-bold text-xs uppercase shadow hover:bg-green-700 transition">
            + New Sale
          </button>
          <button onClick={() => navigate('/purchase-entry')}
            className="bg-blue-600 text-white px-4 py-2 rounded font-bold text-xs uppercase shadow hover:bg-blue-700 transition">
            + Purchase
          </button>
        </div>
      </div>

      {/* Birthday alert */}
      {Number(bday_today) > 0 && (
        <div className="mb-4 bg-yellow-50 border-2 border-yellow-400 rounded-lg p-3 flex items-center gap-3 cursor-pointer"
          onClick={() => navigate('/dob-report')}>
          <span className="text-2xl animate-bounce">🎂</span>
          <p className="font-black text-yellow-800 text-sm">
            {bday_today} Birthday{bday_today > 1 ? 's' : ''} Today! — Click to view
          </p>
        </div>
      )}

      {/* ── TOP 3 BIG STAT CARDS ── */}
      {/* ── DATE FILTER ── */}
<div className="flex flex-wrap items-end gap-3 mb-3">
  <div>
    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</p>
    <input type="date" value={fromDate}
      style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
      onChange={e => setFromDate(e.target.value)}
      className="border p-2 rounded text-xs outline-none focus:border-teal-500" />
  </div>
  <div>
    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</p>
    <input type="date" value={toDate}
      style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
      onChange={e => setToDate(e.target.value)}
      className="border p-2 rounded text-xs outline-none focus:border-teal-500" />
  </div>
  <button onClick={() => fetchFiltered(fromDate, toDate)} disabled={fLoading}
    className="bg-teal-600 text-white px-4 py-2 rounded font-bold text-xs hover:bg-teal-700 transition disabled:opacity-50">
    {fLoading ? 'Loading...' : '🔍 Search'}
  </button>
  <p className="text-[15px] font-black text-slate-400 uppercase tracking-widest self-end pb-2">Overall Summary</p>
</div>

{/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"> */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
  {/* ── Monthly Sales ── */}
  <div
    className="rounded-xl p-5 border-2 border-green-300 bg-green-50 shadow-md cursor-pointer hover:shadow-lg transition"
    onClick={() => navigate('/detailed-sales-report')}
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-[15px] font-black uppercase text-green-700 mb-1 tracking-widest">Monthly Sales</p>
        <p className="text-3xl font-black text-green-800">
          ₹{filtered ? filtered.sale.toFixed(2) : monthTotal.toFixed(2)}
        </p>
        <p className="text-[10px] text-green-600 mt-1">
          {filtered ? filtered.bills : (month_sales?.cnt || 0)} invoice(s) · This Month
        </p>
      </div>
      <span className="text-4xl">📅</span>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="bg-green-100 rounded p-2 text-center">
        <p className="text-[9px] text-green-600 font-bold uppercase">Today</p>
        <p className="text-sm font-black text-green-800">₹{todayTotal.toFixed(2)}</p>
      </div>
      <div className="bg-green-100 rounded p-2 text-center">
        <p className="text-[9px] text-green-600 font-bold uppercase">Today Orders</p>
        <p className="text-sm font-black text-green-800">{today_sales?.cnt || 0}</p>
      </div>
    </div>
  </div>

  {/* ── Monthly Received (includes final payments) ── */}
  <div className="rounded-xl p-5 border-2 border-blue-300 bg-blue-50 shadow-md">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-[15px] font-black uppercase text-blue-700 mb-1 tracking-widest">Monthly Received</p>
        <p className="text-3xl font-black text-blue-800">
          ₹{filtered ? filtered.received.toFixed(2) : monthlyReceived.toFixed(2)}
        </p>
        <p className="text-[10px] text-blue-600 mt-1">Cash + Online + Final · This Month</p>
      </div>
      <span className="text-4xl">💰</span>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="bg-blue-100 rounded p-2 text-center">
        <p className="text-[9px] text-blue-600 font-bold uppercase">💵 Cash</p>
        <p className="text-sm font-black text-blue-800">
          ₹{filtered ? filtered.cash.toFixed(2) : monthlyCash.toFixed(2)}
        </p>
      </div>
      <div className="bg-blue-100 rounded p-2 text-center">
        <p className="text-[9px] text-blue-600 font-bold uppercase">📱 Online</p>
        <p className="text-sm font-black text-blue-800">
          ₹{filtered ? filtered.online.toFixed(2) : monthlyOnline.toFixed(2)}
        </p>
      </div>
    </div>
  </div>

  {/* ── Monthly Pending (includes final payments) ── */}
  {(() => {
    const pendingAmt = filtered ? filtered.pending : balanceDue;
    return (
      <div className={`rounded-xl p-5 border-2 shadow-md
        ${pendingAmt > 0 ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'}`}>
        <div className="flex justify-between items-start">
          <div>
            <p className={`text-[15px] font-black uppercase mb-1 tracking-widest
              ${pendingAmt > 0 ? 'text-red-700' : 'text-green-700'}`}>
              Monthly Pending
            </p>
            <p className={`text-3xl font-black ${pendingAmt > 0 ? 'text-red-800' : 'text-green-800'}`}>
              ₹{pendingAmt.toFixed(2)}
            </p>
            <p className={`text-[10px] mt-1 ${pendingAmt > 0 ? 'text-red-500' : 'text-green-500'}`}>
              {pendingAmt > 0
                ? `⚠️ ${filtered ? filtered.bills : (month_sales?.cnt || 0)} invoice(s) this month`
                : '✅ All payments collected'}
            </p>
          </div>
          <span className="text-4xl">{pendingAmt > 0 ? '⚠️' : '✅'}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className={`rounded p-2 text-center ${pendingAmt > 0 ? 'bg-red-100' : 'bg-green-100'}`}>
            <p className={`text-[9px] font-bold uppercase ${pendingAmt > 0 ? 'text-red-600' : 'text-green-600'}`}>
              Pending Delivery
            </p>
            <p className={`text-sm font-black ${pendingAmt > 0 ? 'text-red-800' : 'text-green-800'}`}>
              {pending_deliveries}
            </p>
          </div>
          <div className={`rounded p-2 text-center ${pendingAmt > 0 ? 'bg-red-100' : 'bg-green-100'}`}>
            <p className={`text-[9px] font-bold uppercase ${pendingAmt > 0 ? 'text-red-600' : 'text-green-600'}`}>
              Due Today
            </p>
            <p className={`text-sm font-black ${pendingAmt > 0 ? 'text-red-800' : 'text-green-800'}`}>
              {today_deliveries}
            </p>
          </div>
        </div>
      </div>
    );
  })()}
<div className="rounded-xl p-5 border-2 border-teal-300 bg-teal-50 shadow-md h-[260px] flex flex-col">

  {/* Header */}
  <div className="flex justify-between items-center mb-3">
    <p className="text-[15px] font-black uppercase text-teal-700">
      Date Wise Sales
    </p>
    <span className="text-xl">📊</span>
  </div>

  {/* Scrollable Content */}
  <div className="flex-1 overflow-y-auto pr-1">
    <div className="space-y-2">
      {filtered?.dateWise?.map((r, i) => (
        <div
          key={i}
          className="flex justify-between items-center border-b border-teal-200 pb-2 text-xs"
        >
          <span className="font-medium text-slate-700">
            {new Date(r.transaction_date).toLocaleDateString('en-GB')}
          </span>

          <span className="font-black text-teal-700">
            ₹{Number(r.sale).toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  </div>

  {/* Footer */}
  <div className="mt-3 pt-2 border-t-2 border-teal-200 flex justify-between items-center">
    <span className="font-bold text-slate-700">
      Grand Total
    </span>

    <span className="font-black text-lg text-teal-700">
      ₹{filtered?.sale?.toFixed(2)}
    </span>
  </div>

</div>
</div>
{/* ── TODAY'S ACTIVITY REPORT ── */}
<div className="mb-6">
  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
    <div className="flex items-center gap-2">
      <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">
        📋 Today's Activity
      </h2>
      <span className="bg-teal-100 text-teal-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
  {fromDate === toDate
    ? fromDate
    : `${fromDate} → ${toDate}`}
</span>
      {actLoading && (
        <span className="text-[10px] text-slate-400 animate-pulse">Refreshing...</span>
      )}
    </div>
    <button
     onClick={() => fetchTodayActivity(fromDate, toDate)}
      className="bg-slate-200 text-slate-700 px-3 py-1 rounded text-[10px] font-bold hover:bg-slate-300 transition">
      🔄 Refresh
    </button>
  </div>

  {todayActivity && (() => {
    const { today_sales = [], cleared_dues = [], summary = {} } = todayActivity;
    const fmt = (v) => Number(v || 0).toFixed(2);

    const totalCashIn =
  Number(summary.total_today_cash || 0) +
  Number(summary.total_today_online || 0) +
  Number(summary.total_cleared_cash || 0) +
  Number(summary.total_cleared_online || 0);

    const duesTotal =
      Number(summary.total_cleared_cash   || 0) +
      Number(summary.total_cleared_online || 0);

    return (
      <>
        {/* Summary Cards */}
        <div className="grid grid-cols-3 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'New Bills',        value: summary.total_today_bills || 0,   prefix: '',  color: 'text-slate-700',  bg: 'bg-slate-100'  },
            { label: 'Total Sale',       value: fmt(summary.total_today_sale),     prefix: '₹', color: 'text-green-700',  bg: 'bg-green-50'   },
            { label: 'Cash Collected',   value: fmt(Number(summary.total_today_cash||0) + Number(summary.total_today_final_cash||0)), prefix: '₹', color: 'text-blue-700',   bg: 'bg-blue-50'    },
            { label: 'Online Collected', value: fmt(Number(summary.total_today_online||0) + Number(summary.total_today_final_online||0)), prefix: '₹', color: 'text-purple-700', bg: 'bg-purple-50'  },
            // { label: 'Dues Cleared',     value: fmt(duesTotal),                    prefix: '₹', color: 'text-amber-700',  bg: 'bg-amber-50'   },
            // { label: 'Total Cash-In',    value: totalCashIn.toFixed(2),            prefix: '₹', color: 'text-teal-700',   bg: 'bg-teal-50 border-teal-300 border-2' },
          ].map(c => (
            <div key={c.label} className={`${c.bg} rounded-lg p-3 border`}>
              <p className="text-[9px] font-bold text-slate-500 uppercase">{c.label}</p>
              <p className={`text-base font-black ${c.color}`}>{c.prefix}{c.value}</p>
            </div>
          ))}
        </div>

        {/* New Sales Table */}
        {today_sales.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-xs font-black text-slate-700 uppercase">🛒 Today's Sale</h3>
              <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {today_sales.length} bills
              </span>
            </div>
            <div className="overflow-x-auto border rounded">
              <table className="w-full text-[11px] border-collapse">
                <thead className="bg-slate-800 text-white uppercase">
                  <tr>
                    <th className="p-2 text-center">Inv #</th>
                    <th className="p-2 text-center">Customer</th>
                    <th className="p-2 text-center">Mobile</th>
                    <th className="p-2 text-right">Total ₹</th>
                    <th className="p-2 text-right">Cash ₹</th>
                    <th className="p-2 text-right">Online ₹</th>
                    <th className="p-2 text-right">Final ₹</th>
                    <th className="p-2 text-right">Balance ₹</th>
                    {/* <th className="p-2">Delivery</th> */}
                    {/* <th className="p-2 text-center">Action</th> */}
                  </tr>
                </thead>
                <tbody>
                  {today_sales.map((r, idx) => {
                    const balance   = Number(r.balance_due || 0);
                    const finalPaid = Number(r.final_cash  || 0) + Number(r.final_online_cash || 0);
                    return (
                      <tr key={r.id}
                        className={`border-b hover:bg-teal-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                        <td className="p-2 font-mono font-bold text-teal-700">#{r.invoice_number || r.id}</td>
                        <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">{r.account_name}</td>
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
                            ? <span className="bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(finalPaid)}</span>
                            : '—'}
                        </td>
                        <td className="p-2 text-right">
                          {balance > 0.005
                            ? <span className="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(balance)}</span>
                            : <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Nil ✓</span>}
                        </td>
                       {/* {/* <td className="p-2 text-slate-500 text-[10px]">{r.delivery_date || '—'}</td> */}
                        {/* <td className="p-2 text-center">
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
                        </td> */}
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
                    <td colSpan="4" className="p-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Dues Cleared Table */}
        {cleared_dues.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-xs font-black text-slate-700 uppercase">✅ Dues Cleared Today</h3>
              <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {cleared_dues.length} customers
              </span>
            </div>
            <div className="overflow-x-auto border-2 border-amber-300 rounded">
              <table className="w-full text-[11px] border-collapse">
                <thead className="bg-amber-600 text-white uppercase">
                  <tr>
                    <th className="p-2">Inv #</th>
                    <th className="p-2">Customer</th>
                    <th className="p-2">Mobile</th>
                    <th className="p-2">Bill Date</th>
                    <th className="p-2 text-right">Bill Total ₹</th>
                    <th className="p-2 text-right">Cash Cleared ₹</th>
                    <th className="p-2 text-right">Online Cleared ₹</th>
                    <th className="p-2 text-right">Remaining ₹</th>
                    <th className="p-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cleared_dues.map((r, idx) => {
                    const remaining = Number(r.balance_due || 0);
                    return (
                      <tr key={r.id}
                        className={`border-b hover:bg-amber-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-amber-50/30'}`}>
                        <td className="p-2 font-mono font-bold text-amber-700">#{r.invoice_number || r.id}</td>
                        <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">{r.account_name}</td>
                        <td className="p-2 font-mono text-slate-500">{r.bill_number || '—'}</td>
                        <td className="p-2 text-slate-500 text-[10px]">{r.transaction_date}</td>
                        <td className="p-2 text-right font-black text-slate-700">₹{fmt(r.total_amount)}</td>
                        <td className="p-2 text-right">
                          {Number(r.final_cash||0) > 0
                            ? <span className="bg-green-100 text-green-800 font-black px-2 py-0.5 rounded text-[10px]">₹{fmt(r.final_cash)}</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td className="p-2 text-right">
                          {Number(r.final_online_cash||0) > 0
                            ? <span className="bg-blue-100 text-blue-800 font-black px-2 py-0.5 rounded text-[10px]">₹{fmt(r.final_online_cash)}</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td className="p-2 text-right">
                          {Math.abs(remaining) < 0.01
                            ? <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[10px]">Settled ✓</span>
                            : <span className="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded text-[10px]">₹{fmt(remaining)} due</span>}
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
                    <td colSpan="5" className="p-2 text-amber-200 text-[10px] uppercase">Total Cleared</td>
                    <td className="p-2 text-right text-green-300">₹{fmt(summary.total_cleared_cash)}</td>
                    <td className="p-2 text-right text-blue-300">₹{fmt(summary.total_cleared_online)}</td>
                    <td colSpan="2" className="p-2 text-right text-amber-200">
                      Total: ₹{fmt(duesTotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {today_sales.length === 0 && cleared_dues.length === 0 && (
          <div className="border-2 border-dashed border-slate-200 rounded p-8 text-center text-slate-400 italic text-sm">
            No sales or due clearances recorded today.
          </div>
        )}
      </>
    );
  })()}
</div>
      {/* ── BOTTOM PANELS ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Recent Sales */}
        {/* <div className="bg-white rounded-lg border shadow-sm overflow-hidden md:col-span-2">
          <div className="bg-slate-800 text-white text-[11px] font-black p-3 uppercase tracking-widest flex justify-between">
            <span>🧾 Recent Sales</span>
            <button onClick={() => navigate('/detailed-sales-report')}
              className="text-slate-400 hover:text-white text-[10px]">View All →</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="p-2 text-left">INV#</th>
                  <th className="p-2 text-left">Customer</th>
                  <th className="p-2 text-left">Date</th>
                  <th className="p-2 text-right">Amount</th>
                  <th className="p-2 text-right">Balance</th>
                  <th className="p-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {recent_sales.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-4 text-center text-slate-400 italic">No sales yet</td>
                  </tr>
                ) : recent_sales.map(s => {
                  // ── Balance includes final payments ──────────────
                  const bal =
                    Number(s.total_amount)
                    - Number(s.cash            || 0)
                    - Number(s.online_cash     || 0)
                    - Number(s.final_cash      || 0)
                    - Number(s.final_online_cash || 0);

                  return (
                    <tr key={s.id} className="border-b hover:bg-slate-50 transition">
                      <td className="p-2 font-mono font-bold text-teal-700">
                        #{s.invoice_number || s.id}
                      </td>
                      <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">
                        {s.account_name || 'Guest'}
                      </td>
                      <td className="p-2 text-slate-400 whitespace-nowrap">{s.transaction_date}</td>
                      <td className="p-2 text-right font-black text-green-700">
                        ₹{Number(s.total_amount).toFixed(2)}
                      </td>
                      <td className="p-2 text-right font-bold">
                        {bal > 0
                          ? <span className="text-red-600">₹{bal.toFixed(2)}</span>
                          : <span className="text-green-500 text-[10px]">✅ Paid</span>}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => navigate(`/print-invoice/${s.id}`)}
                          className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                          Print
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div> */}

        {/* Right column */}
        <div className="flex flex-col gap-4">
{/* {filtered && (
  <div className="bg-teal-700 text-white rounded-xl p-4 mb-4 flex flex-wrap justify-between items-center gap-3 shadow-md">
   <div className="w-full">
  <p className="text-[11px] font-bold uppercase text-teal-200 tracking-widest mb-2">
    📊 Date Wise Sales
  </p>

  <div className="space-y-1 max-h-40 overflow-y-auto">
    {filtered?.dateWise?.map((r, i) => (
      <div
        key={i}
        className="flex justify-between text-xs border-b border-teal-500 pb-1"
      >
        <span>{r.transaction_date}</span>
        <span className="font-black">₹{Number(r.sale).toFixed(2)}</span>
      </div>
    ))}
  </div>
</div>
    <div className="text-right">
      <p className="text-[10px] text-teal-200 uppercase font-bold mb-1">Pending</p>
      <p className={`text-xl font-black ${filtered.pending > 0 ? 'text-red-300' : 'text-green-300'}`}>
        ₹{filtered.pending.toFixed(2)}
      </p>
    </div>
  </div>
)} */}
          {/* Upcoming Deliveries */}
          {/* <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
            <div className="bg-orange-600 text-white text-[11px] font-black p-3 uppercase tracking-widest">
              🚚 Upcoming Deliveries
            </div>
            <div className="divide-y max-h-48 overflow-y-auto">
              {delivery_list.length === 0 ? (
                <p className="p-4 text-center text-slate-400 italic text-xs">No upcoming deliveries</p>
              ) : delivery_list.map(d => (
                <div key={d.id} className="p-2 hover:bg-orange-50 transition">
                  <div className="flex justify-between items-center">
                    <span className="font-bold uppercase text-slate-700 text-[11px]">
                      {d.account_name}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      d.delivery_date === new Date().toISOString().split('T')[0]
                        ? 'bg-red-100 text-red-700'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {d.delivery_date}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">
                    #{d.invoice_number || d.id} · ₹{Number(d.total_amount).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div> */}

          {/* Doctor Referrals */}
          {/* <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
            <div className="bg-red-700 text-white text-[11px] font-black p-3 uppercase tracking-widest">
              👨‍⚕️ Top Referrals (Month)
            </div>
            <div className="divide-y">
              {doctor_refs.length === 0 ? (
                <p className="p-4 text-center text-slate-400 italic text-xs">No referrals this month</p>
              ) : doctor_refs.map((d, i) => (
                <div key={i} className="p-2 flex justify-between items-center hover:bg-red-50 transition">
                  <div>
                    <p className="font-bold text-slate-700 text-[11px]">Dr. {d.refer_name}</p>
                    <p className="text-[9px] text-slate-400">{d.cnt} patient(s)</p>
                  </div>
                  <span className="font-black text-green-700 text-xs">
                    ₹{Number(d.total).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div> */}

        </div>
      </div>
    </div>
  );
}