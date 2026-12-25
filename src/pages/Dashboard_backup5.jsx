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
    });
  } catch (e) { console.error(e); }
  finally { setFLoading(false); }
};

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

<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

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

</div>
      {/* ── BOTTOM PANELS ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Recent Sales */}
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden md:col-span-2">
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
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4">

          {/* Upcoming Deliveries */}
          <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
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
          </div>

          {/* Doctor Referrals */}
          <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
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
          </div>

        </div>
      </div>
    </div>
  );
}