import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import API_BASE_URL from '../config';

export default function DetailedSalesReport() {
  const navigate = useNavigate();
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    from:     new Date().toISOString().split('T')[0],
    to:       new Date().toISOString().split('T')[0],
    customer: '',
    mobile:   '',
    doctor:   '',
    product:  ''
  });

  // ── Summary totals — now one row per transaction ──
  const totalBills        = rows.length;
  const totalQty          = rows.reduce((s, r) => s + Number(r.total_qty      || 0), 0);
  const totalSale         = rows.reduce((s, r) => s + Number(r.total_amount   || 0), 0);
  const totalCash         = rows.reduce((s, r) => s + Number(r.cash           || 0), 0);
  const totalOnline       = rows.reduce((s, r) => s + Number(r.online_cash    || 0), 0);
  const totalFinalCash    = rows.reduce((s, r) => s + Number(r.final_cash     || 0), 0);
  const totalFinalOnline  = rows.reduce((s, r) => s + Number(r.final_online_cash || 0), 0);
  const totalCollected    = totalCash + totalOnline + totalFinalCash + totalFinalOnline;
  const totalBalance      = rows.reduce((s, r) => s + Math.max(0, Number(r.balance_due || 0)), 0);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action:   'get_detailed_sales_report',
        from:     filters.from,
        to:       filters.to,
        customer: filters.customer,
        mobile:   filters.mobile,
        doctor:   filters.doctor,
        product:  filters.product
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

  const deleteSale = async (id) => {
    if (window.confirm("Are you sure you want to delete this invoice? This will also return items to stock.")) {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=delete_transaction&id=${id}`);
        alert(res.data.message);
        fetchReport();
      } catch (err) {
        alert("Delete failed");
      }
    }
  };

  const sendSMS = async (row) => {
    const customerMobile = row.bill_number;
    const customerName   = encodeURIComponent(row.account_name || "Customer");
    const transactionId  = row.id;
    const smsUrl = `https://dzitalinfo.com/whatsapp-sms-api/send-sms?customer_mobile=${customerMobile}&customer_name=${customerName}&transaction_number=${transactionId}&msg_from=dzitalinfo-opticals-crm&to_sms=bill-invoice`;
    try {
      await axios.get(smsUrl);
      alert("SMS Sent Successfully!");
    } catch (err) {
      console.error("SMS Error:", err);
      alert("SMS Triggered (Check API status)");
    }
  };

  const exportExcel = () => {
    const data = rows.map(r => ({
      'Date':              r.transaction_date,
      'Invoice #':         r.invoice_number || r.id,
      'Customer':          r.account_name || '',
      'Mobile':            r.bill_number || '',
      'Age':               r.age || '',
      'Doctor':            r.sd_refer_names || r.refer_name || '-',
      'Products':          r.product_names || '-',
      'Product Types':     r.product_types || '-',
      'Brands':            r.brands || '-',
      'Total Qty':         r.total_qty || 0,
      'Total Amount':      r.total_amount || 0,
      'Cash':              r.cash || 0,
      'Online':            r.online_cash || 0,
      'Online Mode':       r.online_payment_mode || '-',
      'Final Cash':        r.final_cash || 0,
      'Final Online':      r.final_online_cash || 0,
      'Final Mode':        r.final_online_payment_mode || '-',
      'Final Pay Date':    r.final_payment_date || '-',
      'Balance Due':       Number(r.balance_due || 0).toFixed(2),
      'Delivery Date':     r.delivery_date || '-',
      'DV RE':             `${r.dv_re_sph||''}/${r.dv_re_cyl||''}/${r.dv_re_axis||''}`,
      'DV LE':             `${r.dv_le_sph||''}/${r.dv_le_cyl||''}/${r.dv_le_axis||''}`,
      'NV RE':             `${r.nv_re_sph||''}/${r.nv_re_cyl||''}/${r.nv_re_axis||''}`,
      'NV LE':             `${r.nv_le_sph||''}/${r.nv_le_cyl||''}/${r.nv_le_axis||''}`,
      'ADD':               `${r.add_re_sph||''}/${r.add_le_sph||''}`,
      'PD':                r.pd_distance || '',
      'Lens Note':         r.lens_type_note || '',
      'Rx Note':           r.prescription_note || '',
      'Address':           r.address || '',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Detailed Sales');
    XLSX.writeFile(wb, `Detailed_Sales_${filters.from}_${filters.to}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text('DETAILED SALES REPORT', 14, 14);
    doc.setFontSize(8);
    doc.text(`Period: ${filters.from} to ${filters.to}  |  Total Bills: ${totalBills}  |  Total: ₹${totalSale.toFixed(2)}`, 14, 20);
    doc.autoTable({
      startY: 24,
      theme: 'grid',
      styles: { fontSize: 6.5 },
      headStyles: { fillColor: [15, 118, 110] },
      head: [[
        'Date', 'INV#', 'Customer', 'Mobile', 'Doctor',
        'Products', 'Qty', 'Total ₹',
        'DV RE', 'DV LE',
        'Cash', 'Online', 'Balance'
      ]],
      body: rows.map(r => [
        r.transaction_date,
        r.invoice_number || r.id,
        (r.account_name || '').toUpperCase(),
        r.bill_number || '-',
        r.sd_refer_names || r.refer_name || '-',
        r.product_names || '-',
        r.total_qty || 0,
        `₹${Number(r.total_amount || 0).toFixed(2)}`,
        `${r.dv_re_sph||'-'}/${r.dv_re_cyl||'-'}/${r.dv_re_axis||'-'}`,
        `${r.dv_le_sph||'-'}/${r.dv_le_cyl||'-'}/${r.dv_le_axis||'-'}`,
        `₹${Number(r.cash || 0).toFixed(2)}`,
        `₹${Number(r.online_cash || 0).toFixed(2)}`,
        `₹${Number(r.balance_due || 0).toFixed(2)}`,
      ])
    });
    doc.save(`Detailed_Sales_${filters.from}.pdf`);
  };
const printReport = () => {
  const printContent = `
    <html><head><title>Sales Report</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 10px; }
      h2 { font-size: 14px; margin-bottom: 4px; }
      p { font-size: 10px; color: #666; margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #0f766e; color: white; padding: 5px 4px; text-align: left; font-size: 9px; }
      td { padding: 4px; border-bottom: 1px solid #e2e8f0; font-size: 9px; }
      tr:nth-child(even) { background: #f8fafc; }
      tfoot td { background: #1e293b; color: white; font-weight: bold; padding: 5px 4px; }
      .text-right { text-align: right; }
      .text-center { text-align: center; }
      .badge-due { background: #fee2e2; color: #b91c1c; padding: 1px 4px; border-radius: 3px; }
      .badge-paid { background: #dcfce7; color: #15803d; padding: 1px 4px; border-radius: 3px; }
    </style></head><body>
    <h2>DETAILED SALES REPORT</h2>
    <p>Period: ${filters.from} to ${filters.to} | Total Bills: ${totalBills} | Total Sale: ₹${totalSale.toFixed(2)} | Collected: ₹${totalCollected.toFixed(2)} | Balance Due: ₹${totalBalance.toFixed(2)}</p>
    <table>
      <thead><tr>
        <th>Date</th><th>INV #</th><th>Customer</th><th>Mobile</th>
        <th>Doctor</th><th>Products</th><th class="text-center">Qty</th>
        <th class="text-right">Total ₹</th><th>Payment</th>
        <th class="text-right">Balance</th><th>Delivery</th>
      </tr></thead>
      <tbody>
        ${rows.map(r => {
          const balDue  = Number(r.balance_due || 0);
          const hasFinal = Number(r.final_cash || 0) + Number(r.final_online_cash || 0) > 0;
          let paymentStr = '';
          if (Number(r.cash || 0) > 0)        paymentStr += `Cash ₹${Number(r.cash).toFixed(2)} `;
          if (Number(r.online_cash || 0) > 0)  paymentStr += `Online ₹${Number(r.online_cash).toFixed(2)}${r.online_payment_mode ? '('+r.online_payment_mode+')' : ''} `;
          if (hasFinal) {
            if (Number(r.final_cash || 0) > 0)        paymentStr += `| Final Cash ₹${Number(r.final_cash).toFixed(2)} `;
            if (Number(r.final_online_cash || 0) > 0)  paymentStr += `Final Online ₹${Number(r.final_online_cash).toFixed(2)} `;
          }
          return `<tr>
            <td>${r.transaction_date}</td>
            <td>#${r.invoice_number || r.id}</td>
            <td>${(r.account_name || 'Guest').toUpperCase()}${r.age ? ' ('+r.age+'y)' : ''}</td>
            <td>${r.bill_number || '-'}</td>
            <td>${(r.sd_refer_names || r.refer_name) ? 'Dr. '+(r.sd_refer_names || r.refer_name) : '-'}</td>
            <td>${r.product_names || '-'}</td>
            <td class="text-center">${r.total_qty || 0}</td>
            <td class="text-right">₹${Number(r.total_amount || 0).toFixed(2)}</td>
            <td>${paymentStr || '-'}</td>
            <td class="text-right"><span class="${balDue > 0.005 ? 'badge-due' : 'badge-paid'}">${balDue > 0.005 ? '₹'+balDue.toFixed(2) : 'Paid ✓'}</span></td>
            <td>${r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '-'}</td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot><tr>
        <td colspan="6" class="text-right">Totals (${totalBills} bills):</td>
        <td class="text-center">${totalQty}</td>
        <td class="text-right">₹${totalSale.toFixed(2)}</td>
        <td>Cash ₹${(totalCash+totalFinalCash).toFixed(2)} | Online ₹${(totalOnline+totalFinalOnline).toFixed(2)} | Total ₹${totalCollected.toFixed(2)}</td>
        <td class="text-right">₹${totalBalance.toFixed(2)}</td>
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
  const inputCls = "border p-2 rounded text-xs w-full outline-none focus:border-teal-500";
  const labelCls = "text-[10px] font-bold text-slate-500 uppercase mb-1 block";

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-teal-600 min-h-screen">

      {/* ── Title ── */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-black text-teal-700 uppercase">Detailed Sales Report</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">One row per invoice — filter by date, product, customer, mobile or doctor</p>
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

      {/* ── Filters ── */}
      <div className="bg-slate-50 border rounded p-4 mb-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div>
          <label className={labelCls}>From Date</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.from} onChange={e => upd('from', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>To Date</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.to} onChange={e => upd('to', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Customer Name</label>
          <input className={inputCls} placeholder="Search customer..."
            value={filters.customer} onChange={e => upd('customer', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Mobile No</label>
          <input className={inputCls} placeholder="Search mobile..."
            value={filters.mobile} onChange={e => upd('mobile', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Doctor / Referral</label>
          <input className={inputCls} placeholder="Search doctor..."
            value={filters.doctor} onChange={e => upd('doctor', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Product / Code / Brand</label>
          <input className={inputCls} placeholder="Search product..."
            value={filters.product} onChange={e => upd('product', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div className="flex flex-col justify-end">
          <button onClick={fetchReport} disabled={loading}
            className="bg-teal-600 text-white py-2 rounded font-bold text-xs hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Loading...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
        {[
          { label: 'Total Bills',      value: totalBills,                        color: 'text-slate-700',  bg: 'bg-slate-100', prefix: '',  raw: true },
          { label: 'Total Items',      value: totalQty,                          color: 'text-slate-600',  bg: 'bg-slate-50',  prefix: '',  raw: true },
          { label: 'Total Sale',       value: totalSale,                         color: 'text-green-700',  bg: 'bg-green-50',  prefix: '₹' },
          { label: 'Cash Collected',   value: totalCash + totalFinalCash,        color: 'text-blue-700',   bg: 'bg-blue-50',   prefix: '₹' },
          { label: 'Online Collected', value: totalOnline + totalFinalOnline,    color: 'text-purple-700', bg: 'bg-purple-50', prefix: '₹' },
          { label: 'Total Collected',  value: totalCollected,                    color: 'text-teal-700',   bg: 'bg-teal-50',   prefix: '₹' },
          { label: 'Balance Due',      value: totalBalance,                      color: 'text-red-700',    bg: 'bg-red-50',    prefix: '₹' },
        ].map(c => (
          <div key={c.label} className={`${c.bg} rounded p-3 border`}>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{c.label}</p>
            <p className={`text-lg font-black ${c.color}`}>
              {c.prefix}{c.raw ? c.value : c.value.toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto border rounded">
        <table className="w-full text-left text-[11px] border-collapse">
          <thead className="bg-slate-800 text-white uppercase sticky top-0">
            <tr>
              <th className="p-2 whitespace-nowrap">Date</th>
              <th className="p-2 whitespace-nowrap">INV #</th>
              <th className="p-2 whitespace-nowrap">Customer</th>
              <th className="p-2 whitespace-nowrap">Mobile</th>
              <th className="p-2 whitespace-nowrap">Doctor</th>
              <th className="p-2 whitespace-nowrap">Products</th>
              <th className="p-2 whitespace-nowrap">Types / Brands</th>
              <th className="p-2 text-center whitespace-nowrap">Items</th>
              <th className="p-2 text-right whitespace-nowrap">Total ₹</th>
              {/* <th className="p-2 whitespace-nowrap">DV RE / LE</th> */}
              {/* <th className="p-2 whitespace-nowrap">NV RE / LE</th> */}
              {/* <th className="p-2 whitespace-nowrap">ADD / PD</th> */}
              <th className="p-2 whitespace-nowrap">Payment</th>
              <th className="p-2 text-right whitespace-nowrap">Balance ₹</th>
              <th className="p-2 whitespace-nowrap">Delivery</th>
              <th className="p-2 text-center whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="16" className="p-10 text-center text-teal-600 font-bold">Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan="16" className="p-10 text-center text-slate-400 italic">
                  No records found. Adjust filters and click Search.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const balDue   = Number(r.balance_due || 0);
                const hasFinal = Number(r.final_cash || 0) + Number(r.final_online_cash || 0) > 0;
                const dvRE     = (r.dv_re_sph || r.dv_re_cyl || r.dv_re_axis)
                                   ? `${r.dv_re_sph||'-'}/${r.dv_re_cyl||'-'}/${r.dv_re_axis||'-'}` : null;
                const dvLE     = (r.dv_le_sph || r.dv_le_cyl || r.dv_le_axis)
                                   ? `${r.dv_le_sph||'-'}/${r.dv_le_cyl||'-'}/${r.dv_le_axis||'-'}` : null;
                const nvRE     = (r.nv_re_sph || r.nv_re_cyl || r.nv_re_axis)
                                   ? `${r.nv_re_sph||'-'}/${r.nv_re_cyl||'-'}/${r.nv_re_axis||'-'}` : null;
                const nvLE     = (r.nv_le_sph || r.nv_le_cyl || r.nv_le_axis)
                                   ? `${r.nv_le_sph||'-'}/${r.nv_le_cyl||'-'}/${r.nv_le_axis||'-'}` : null;

                return (
                  <tr key={r.id}
                    className={`border-b transition hover:bg-teal-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>

                    {/* Date */}
                    <td className="p-2 whitespace-nowrap text-slate-500">{r.transaction_date}</td>

                    {/* Invoice # */}
                    <td className="p-2 font-mono font-bold text-teal-700 whitespace-nowrap">
                      #{r.invoice_number || r.id}
                    </td>

                    {/* Customer */}
                    <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">
                      {r.account_name || 'Guest'}
                      {r.age ? <span className="ml-1 text-[9px] text-slate-400 font-normal">({r.age}y)</span> : ''}
                    </td>

                    {/* Mobile */}
                    <td className="p-2 font-mono text-slate-500 whitespace-nowrap">{r.bill_number || '-'}</td>

                    {/* Doctor */}
                    <td className="p-2 text-red-600 font-bold whitespace-nowrap text-[10px]">
  {(r.sd_refer_names || r.refer_name)
    ? `Dr. ${r.sd_refer_names || r.refer_name}`
    : '-'}
</td>

                    {/* Products */}
                    <td className="p-2 max-w-[160px]">
                      <div className="font-bold text-blue-700 text-[10px] leading-tight">
                        {r.product_names || '-'}
                      </div>
                    </td>

                    {/* Types / Brands */}
                    <td className="p-2 whitespace-nowrap text-[10px]">
                      {r.product_types && (
                        <div className="text-purple-600 font-bold">{r.product_types}</div>
                      )}
                      {r.brands && (
                        <div className="text-slate-400">{r.brands}</div>
                      )}
                    </td>

                    {/* Items count + qty */}
                    <td className="p-2 text-center whitespace-nowrap">
                      <div className="font-black text-slate-700">{r.total_qty || 0}</div>
                      <div className="text-[9px] text-slate-400">{r.item_count || 0} lines</div>
                    </td>

                    {/* Total Amount */}
                    <td className="p-2 text-right font-black text-green-700 whitespace-nowrap">
                      ₹{Number(r.total_amount || 0).toFixed(2)}
                    </td>

                    {/* DV RE / LE */}
                    {/* <td className="p-2 whitespace-nowrap text-[10px] font-mono">
                      {dvRE
                        ? <><div className="text-blue-600">R: {dvRE}</div><div className="text-teal-600">L: {dvLE || '-'}</div></>
                        : <span className="text-slate-300">-</span>}
                    </td> */}

                    {/* NV RE / LE */}
                    {/* <td className="p-2 whitespace-nowrap text-[10px] font-mono">
                      {nvRE
                        ? <><div className="text-blue-600">R: {nvRE}</div><div className="text-teal-600">L: {nvLE || '-'}</div></>
                        : <span className="text-slate-300">-</span>}
                    </td> */}

                    {/* ADD / PD */}
                    {/* <td className="p-2 whitespace-nowrap text-[10px]">
                      {(r.add_re_sph || r.add_le_sph) && (
                        <div className="text-slate-500 font-mono">
                          {r.add_re_sph || '-'} / {r.add_le_sph || '-'}
                        </div>
                      )}
                      {r.pd_distance && (
                        <div className="text-slate-400">PD: {r.pd_distance}</div>
                      )}
                      {r.lens_type_note && (
                        <div className="text-teal-600 text-[9px]">{r.lens_type_note}</div>
                      )}
                      {!r.add_re_sph && !r.add_le_sph && !r.pd_distance && !r.lens_type_note && (
                        <span className="text-slate-300">-</span>
                      )}
                    </td> */}

                    {/* Payment */}
                    <td className="p-2 whitespace-nowrap text-[10px]">
                      {Number(r.cash || 0) > 0 &&
                        <div className="text-green-600 font-bold">💵 ₹{Number(r.cash).toFixed(2)}</div>}
                      {Number(r.online_cash || 0) > 0 &&
                        <div className="text-blue-600 font-bold">
                          📱 ₹{Number(r.online_cash).toFixed(2)}
                          {r.online_payment_mode &&
                            <span className="text-slate-400 ml-1 font-normal">({r.online_payment_mode})</span>}
                        </div>}
                      {hasFinal && (
                        <div className="mt-0.5 border-t border-dashed border-amber-300 pt-0.5">
                          {Number(r.final_cash || 0) > 0 &&
                            <div className="text-amber-700 font-bold">
                              💵 ₹{Number(r.final_cash).toFixed(2)}
                              <span className="text-amber-400 font-normal text-[9px] ml-1">final</span>
                            </div>}
                          {Number(r.final_online_cash || 0) > 0 &&
                            <div className="text-amber-600 font-bold">
                              📱 ₹{Number(r.final_online_cash).toFixed(2)}
                              {r.final_online_payment_mode &&
                                <span className="text-slate-400 ml-1 font-normal">({r.final_online_payment_mode})</span>}
                              <span className="text-amber-400 font-normal text-[9px] ml-1">final</span>
                            </div>}
                          {r.final_payment_date &&
                            <div className="text-slate-400 text-[9px]">{r.final_payment_date}</div>}
                        </div>
                      )}
                      {Number(r.cash || 0) === 0 && Number(r.online_cash || 0) === 0 && !hasFinal &&
                        <span className="text-slate-300">-</span>}
                    </td>

                    {/* Balance Due */}
                    <td className="p-2 text-right whitespace-nowrap">
                      {balDue > 0.005
                        ? <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-red-50 text-red-700 border border-red-200 font-bold">
                            ₹{balDue.toFixed(2)}
                          </span>
                        : <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-green-50 text-green-700 border border-green-200 font-bold">
                            Paid ✓
                          </span>}
                    </td>

                    {/* Delivery Date */}
                    <td className="p-2 whitespace-nowrap text-[10px]">
                      {r.delivery_date && r.delivery_date !== '0000-00-00'
                        ? <span className={`px-1.5 py-0.5 rounded font-bold ${
                            r.delivery_date < new Date().toISOString().split('T')[0]
                              ? 'bg-red-100 text-red-700'
                              : r.delivery_date === new Date().toISOString().split('T')[0]
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-blue-50 text-blue-600'
                          }`}>{r.delivery_date}</span>
                        : <span className="text-slate-300">-</span>}
                    </td>

                    {/* Actions */}
                    <td className="p-2 text-center whitespace-nowrap">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => sendSMS(r)}
                          className="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-green-600 hover:text-white transition">
                          SMS
                        </button>
                        <button onClick={() => navigate(`/print-invoice/${r.id}`)}
                          className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                          Print
                        </button>
                        <button onClick={() => navigate(`/order-panel/${r.id}`)}
                          className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-amber-600 hover:text-white transition">
                          Edit
                        </button>
                        <button onClick={() => deleteSale(r.id)}
                          className="bg-red-100 text-red-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-red-600 hover:text-white transition">
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          {rows.length > 0 && (
            <tfoot className="bg-slate-800 text-white font-black text-xs sticky bottom-0">
              <tr>
                <td colSpan="7" className="p-2 text-right uppercase text-slate-400 text-[10px]">
                  Totals ({totalBills} bills):
                </td>
                {/* Items */}
                <td className="p-2 text-center">
                  <div>{totalQty}</div>
                  <div className="text-[9px] text-slate-400 font-normal">qty</div>
                </td>
                {/* Total Sale */}
                <td className="p-2 text-right text-green-300">
                  ₹{totalSale.toFixed(2)}
                </td>
                {/* DV / NV / ADD */}
                {/* <td colSpan="1" className="p-2"></td> */}
                {/* Payment */}
                <td className="p-2 text-[10px]">
                  <div className="text-green-300">💵 ₹{(totalCash + totalFinalCash).toFixed(2)}</div>
                  <div className="text-blue-300">📱 ₹{(totalOnline + totalFinalOnline).toFixed(2)}</div>
                  <div className="text-slate-300 text-[9px]">Total: ₹{totalCollected.toFixed(2)}</div>
                </td>
                {/* Balance */}
                <td className="p-2 text-right text-red-300">
                  ₹{totalBalance.toFixed(2)}
                </td>
                {/* Delivery + Action */}
                <td colSpan="2" className="p-2"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}