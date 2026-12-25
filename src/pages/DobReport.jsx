import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import API_BASE_URL from '../config';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
const MONTHS = [
  { value: '', label: 'All Months' },
  { value: '1',  label: 'January' },  { value: '2',  label: 'February' },
  { value: '3',  label: 'March' },    { value: '4',  label: 'April' },
  { value: '5',  label: 'May' },      { value: '6',  label: 'June' },
  { value: '7',  label: 'July' },     { value: '8',  label: 'August' },
  { value: '9',  label: 'September' },{ value: '10', label: 'October' },
  { value: '11', label: 'November' }, { value: '12', label: 'December' },
];

export default function DobReport() {
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    from: '', to: '', name: '', mobile: '', month: '', acc_type: ''
  });

  const todayRows    = rows.filter(r => r.is_today === '1' || r.is_today === 1);
  const upcomingRows = rows.filter(r => {
    const d = Number(r.days_until_birthday);
    return d > 0 && d <= 30;
  });

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action: 'get_dob_report', ...filters
      });
      const res = await axios.get(`${API_BASE_URL}api?${params}`);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  const upd = (k, v) => setFilters(p => ({ ...p, [k]: v }));

  const exportExcel = () => {
    const data = rows.map(r => ({
      'Name':         r.name,
      'Type':         r.account_type,
      'Mobile':       r.mobile,
      'Email':        r.email || '-',
      'Date of Birth':r.date_of_birth,
      'Birthday':     r.birthday_display,
      'Age':          r.calculated_age,
      'Days Until':   r.days_until_birthday,
      'Address':      r.address || '-',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DOB Report');
    XLSX.writeFile(wb, `DOB_Report.xlsx`);
  };
const exportPDF = () => {
  const { jsPDF } = require('jspdf');
  const autoTable = require('jspdf-autotable').default;
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text('DATE OF BIRTH REPORT', 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 21);

  autoTable(doc, {
    startY: 26,
    theme: 'grid',
    styles: { fontSize: 7 },
    headStyles: { fillColor: [219, 39, 119] },
    head: [['#', 'Name', 'Type', 'Mobile', 'Date of Birth', 'Birthday', 'Age', 'Days Until', 'Address']],
    body: rows.map((r, idx) => [
      idx + 1,
      r.name + (r.account_type === 'doctors' ? ' (DR.)' : ''),
      r.account_type === 'doctors' ? 'Doctor' : 'Customer',
      r.mobile || '-',
      r.date_of_birth,
      r.birthday_display,
      r.calculated_age + ' yrs',
      (r.is_today === '1' || r.is_today === 1) ? 'TODAY' : r.days_until_birthday + 'd',
      r.address || '-',
    ])
  });

  doc.save('DOB_Report.pdf');
};

const printReport = () => {
  const printContent = `
    <html><head><title>Date of Birth Report</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 11px; }
      h2 { font-size: 14px; margin-bottom: 4px; color: #be185d; }
      p { font-size: 10px; color: #666; margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1e293b; color: white; padding: 6px 4px; text-align: left; font-size: 10px; }
      td { padding: 5px 4px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
      tr:nth-child(even) { background: #f8fafc; }
      .today-row { background: #fefce8 !important; }
      tfoot td { background: #1e293b; color: white; font-weight: bold; padding: 6px 4px; }
      .text-center { text-align: center; }
      .badge-today { color: #854d0e; font-weight: bold; }
      .badge-soon  { color: #be185d; font-weight: bold; }
      .badge-far   { color: #94a3b8; }
      .type-dr   { color: #b91c1c; font-size: 9px; font-weight: bold; }
      .type-cust { color: #1d4ed8; font-size: 9px; font-weight: bold; }
    </style></head><body>
    <h2>🎂 DATE OF BIRTH REPORT</h2>
    <p>Generated: ${new Date().toLocaleString()}${filters.month ? ' | Month: ' + MONTHS.find(m => m.value === filters.month)?.label : ''}${filters.name ? ' | Name: ' + filters.name : ''}</p>
    ${todayRows.length > 0 ? `<p style="background:#fefce8;border:1px solid #fbbf24;padding:6px;border-radius:4px;font-weight:bold;color:#854d0e;">🎂 Birthdays Today: ${todayRows.map(r => r.name).join(', ')}</p>` : ''}
    <table>
      <thead><tr>
        <th>#</th><th>Name</th><th>Type</th><th>Mobile</th>
        <th>Date of Birth</th><th>Birthday</th><th>Age</th>
        <th class="text-center">Days Until</th><th>Address</th>
      </tr></thead>
      <tbody>
        ${rows.map((r, idx) => {
          const isToday = r.is_today === '1' || r.is_today === 1;
          const days = Number(r.days_until_birthday);
          return `<tr class="${isToday ? 'today-row' : ''}">
            <td>${idx + 1}</td>
            <td><b>${r.name}</b>${r.account_type === 'doctors' ? ' <span class="type-dr">DR.</span>' : ''}</td>
            <td>${r.account_type === 'doctors'
              ? '<span class="type-dr">Doctor</span>'
              : '<span class="type-cust">Customer</span>'}</td>
            <td>${r.mobile || '-'}</td>
            <td>${r.date_of_birth}</td>
            <td>🎂 ${r.birthday_display}</td>
            <td>${r.calculated_age} yrs</td>
            <td class="text-center ${isToday ? 'badge-today' : days <= 7 ? 'badge-soon' : 'badge-far'}">
              ${isToday ? 'TODAY' : days + 'd'}
            </td>
            <td>${r.address || '-'}</td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot><tr>
        <td colspan="8" style="text-align:right">Total Records: ${rows.length}</td>
        <td></td>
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
  const inputCls = "border p-2 rounded text-xs w-full outline-none focus:border-pink-400";
  const labelCls = "text-[10px] font-bold text-slate-500 uppercase mb-1 block";

  const getBadge = (r) => {
    const d = Number(r.days_until_birthday);
    if (r.is_today === '1' || r.is_today === 1)
      return <span className="bg-yellow-400 text-yellow-900 text-[9px] font-black px-2 py-0.5 rounded-full animate-pulse">🎂 TODAY!</span>;
    if (d <= 7)
      return <span className="bg-pink-100 text-pink-700 text-[9px] font-bold px-2 py-0.5 rounded-full">🎁 {d}d</span>;
    if (d <= 30)
      return <span className="bg-blue-50 text-blue-600 text-[9px] font-bold px-2 py-0.5 rounded-full">📅 {d}d</span>;
    return null;
  };

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-pink-500 min-h-screen">

      {/* Title */}
      <div className="flex justify-between items-center mb-4">
  <div>
    <h2 className="text-xl font-black text-pink-700 uppercase">Date of Birth Report</h2>
    <p className="text-[10px] text-slate-400 mt-0.5">Birthday-wise customer & doctor data</p>
  </div>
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
</div>
      {/* Alert banners */}
      {todayRows.length > 0 && (
        <div className="mb-4 bg-yellow-50 border-2 border-yellow-400 rounded p-3 flex items-center gap-3">
          <span className="text-2xl">🎂</span>
          <div>
            <p className="font-black text-yellow-800 text-sm">
              {todayRows.length} Birthday{todayRows.length > 1 ? 's' : ''} Today!
            </p>
            <p className="text-xs text-yellow-700">
              {todayRows.map(r => r.name).join(', ')}
            </p>
          </div>
        </div>
      )}

      {upcomingRows.length > 0 && (
        <div className="mb-4 bg-pink-50 border border-pink-200 rounded p-3 flex items-center gap-3">
          <span className="text-xl">🎁</span>
          <p className="text-xs text-pink-700 font-bold">
            {upcomingRows.length} upcoming birthday{upcomingRows.length > 1 ? 's' : ''} within 30 days
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="bg-slate-50 border rounded p-4 mb-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div>
          <label className={labelCls}>DOB From</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.from} onChange={e => upd('from', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>DOB To</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.to} onChange={e => upd('to', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Birth Month</label>
          <select className={inputCls}
            value={filters.month} onChange={e => upd('month', e.target.value)}>
            {MONTHS.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Account Type</label>
          <select className={inputCls}
            value={filters.acc_type} onChange={e => upd('acc_type', e.target.value)}>
            <option value="">All Types</option>
            <option value="accounts">Customers</option>
            <option value="doctors">Doctors</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Name</label>
          <input className={inputCls} placeholder="Search name..."
            value={filters.name} onChange={e => upd('name', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Mobile</label>
          <input className={inputCls} placeholder="Search mobile..."
            value={filters.mobile} onChange={e => upd('mobile', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div className="flex flex-col justify-end">
          <button onClick={fetchReport} disabled={loading}
            className="bg-pink-600 text-white py-2 rounded font-bold text-xs hover:bg-pink-700 transition disabled:opacity-50">
            {loading ? 'Loading...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Total Records', value: rows.length,           bg: 'bg-slate-100',  color: 'text-slate-700' },
          { label: 'Birthdays Today', value: todayRows.length,    bg: 'bg-yellow-50',  color: 'text-yellow-700' },
          { label: 'Within 30 Days', value: upcomingRows.length,  bg: 'bg-pink-50',    color: 'text-pink-700' },
          { label: 'Customers',
            value: rows.filter(r => r.account_type === 'accounts').length,
            bg: 'bg-blue-50', color: 'text-blue-700' },
        ].map(c => (
          <div key={c.label} className={`${c.bg} rounded p-3 border`}>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{c.label}</p>
            <p className={`text-2xl font-black ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto border rounded">
        <table className="w-full text-left text-[15px] border-collapse">
          <thead className="bg-slate-800 text-white uppercase sticky top-0">
            <tr>
              <th className="p-2">#</th>
              <th className="p-2">Name</th>
              <th className="p-2">Type</th>
              <th className="p-2">Mobile</th>
              <th className="p-2">Date of Birth</th>
              <th className="p-2 text-center">Birthday</th>
              <th className="p-2 text-center">Age</th>
              <th className="p-2 text-center">Days Until</th>
              <th className="p-2">Address</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="10" className="p-10 text-center text-pink-600 font-bold">Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan="10" className="p-10 text-center text-slate-400 italic">
                  No records found. Click Search to load data.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const isToday  = r.is_today === '1' || r.is_today === 1;
                const days     = Number(r.days_until_birthday);
                const rowBg    = isToday
                  ? 'bg-yellow-50 border-yellow-200'
                  : days <= 7
                  ? 'bg-pink-50/60'
                  : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';

                return (
                  <tr key={r.id} className={`border-b transition hover:bg-pink-50 ${rowBg}`}>
                    <td className="p-2 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="p-2 font-bold uppercase text-slate-800">
                      {r.name}
                      {r.account_type === 'doctors' &&
                        <span className="ml-1 text-[9px] text-red-500 font-bold">DR.</span>}
                    </td>
                    <td className="p-2">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        r.account_type === 'doctors'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {r.account_type === 'doctors' ? 'Doctor' : 'Customer'}
                      </span>
                    </td>
                    <td className="p-2 font-mono text-slate-600">{r.mobile || '-'}</td>
                    <td className="p-2 font-bold text-slate-700">{r.date_of_birth}</td>
                    <td className="p-2 text-center font-bold text-pink-600">
                      🎂 {r.birthday_display}
                    </td>
                    <td className="p-2 text-center font-black text-slate-700">
                      {r.calculated_age}
                      <span className="text-[15px] text-slate-400 font-normal ml-0.8">yrs</span>
                    </td>
                    <td className="p-2 text-center">
                      {isToday ? (
                        <span className="font-black text-yellow-600">TODAY</span>
                      ) : (
                        <span className={`font-bold ${days <= 7 ? 'text-pink-600' : days <= 30 ? 'text-blue-600' : 'text-slate-400'}`}>
                          {days}d
                        </span>
                      )}
                    </td>
                    <td className="p-2 font-bold uppercase text-slate-800]">{r.address || '-'}</td>
                    <td className="p-2">{getBadge(r)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="bg-slate-100 text-xs font-bold border-t-2">
              <tr>
                <td colSpan="6" className="p-2 text-right text-slate-500 uppercase text-[15px]">
                  Total Records:
                </td>
                <td colSpan="4" className="p-2 text-slate-700 font-black">
                  {rows.length} accounts
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}