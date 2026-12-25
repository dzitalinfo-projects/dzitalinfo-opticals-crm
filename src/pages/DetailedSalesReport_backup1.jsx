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

  // ── summary cards — now include final payments ──
  const totalQty        = rows.reduce((s, r) => s + Math.abs(Number(r.quantity    || 0)), 0);
  const totalSale       = rows.reduce((s, r) => s + Number(r.line_total           || 0), 0);
  const totalCash       = rows.reduce((s, r) => s + Number(r.cash                 || 0), 0);
  const totalOnline     = rows.reduce((s, r) => s + Number(r.online_cash          || 0), 0);
  const totalFinalCash  = rows.reduce((s, r) => s + Number(r.final_cash           || 0), 0);
  const totalFinalOnline= rows.reduce((s, r) => s + Number(r.final_online_cash    || 0), 0);
  const totalDiscount   = rows.reduce((s, r) => s + Number(r.disc_amt || 0) * Math.abs(Number(r.quantity || 0)), 0);
  const totalCollected  = totalCash + totalOnline + totalFinalCash + totalFinalOnline;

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
    if (window.confirm("Are you sure you want to delete this invoice?")) {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=delete_transaction&id=${id}`);
        alert(res.data.message);
        fetchReport();
      } catch (err) {
        alert("Delete failed");
      }
    }
  };

  const sendSMS = async (sale) => {
    const customerMobile = sale.bill_number;
    const customerName   = encodeURIComponent(sale.account_name || "Customer");
    const transactionId  = sale.id;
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
      'Date':           r.transaction_date,
      'Invoice #':      r.invoice_number || r.transaction_id,
      'Customer':       r.account_name,
      'Mobile':         r.bill_number,
      'Doctor':         r.refer_name || '-',
      'Product':        r.product_name,
      'Code':           r.product_code,
      'Brand':          r.brand,
      'Type':           r.product_type,
      'Lens Type':      r.lens_type || '-',
      'Index':          r.refractive_index || '-',
      'Qty':            r.quantity,
      'Rate':           r.rate || r.sale_price,
      'Disc%':          r.disc_per || 0,
      'Disc Amt':       r.disc_amt || 0,
      'Sale Price':     r.sale_price,
      'Line Total':     r.line_total,
      'DV RE':          `${r.dv_re_sph||''}/${r.dv_re_cyl||''}/${r.dv_re_axis||''}`,
      'DV LE':          `${r.dv_le_sph||''}/${r.dv_le_cyl||''}/${r.dv_le_axis||''}`,
      'Cash':           r.cash || 0,
      'Online':         r.online_cash || 0,
      'Online Mode':    r.online_payment_mode || '-',
      'Final Cash':     r.final_cash || 0,
      'Final Online':   r.final_online_cash || 0,
      'Final Mode':     r.final_online_payment_mode || '-',
      'Final Pay Date': r.final_payment_date || '-',
      'Balance Due':    Number(r.balance_due || 0).toFixed(2),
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
    doc.text(`Period: ${filters.from} to ${filters.to}`, 14, 20);
    doc.autoTable({
      startY: 24,
      theme: 'grid',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [15, 118, 110] },
      head: [[
        'Date','INV#','Customer','Mobile','Doctor',
        'Product','Type','Qty','Rate','Disc','Total',
        'DV RE','DV LE','Balance Due'
      ]],
      body: rows.map(r => [
        r.transaction_date,
        r.invoice_number || r.transaction_id,
        (r.account_name || '').toUpperCase(),
        r.bill_number || '-',
        r.refer_name  || '-',
        r.product_name,
        r.product_type,
        r.quantity,
        `₹${Number(r.sale_price).toFixed(2)}`,
        `₹${Number(r.disc_amt || 0).toFixed(2)}`,
        `₹${Number(r.line_total).toFixed(2)}`,
        `${r.dv_re_sph||'-'}/${r.dv_re_cyl||'-'}/${r.dv_re_axis||'-'}`,
        `${r.dv_le_sph||'-'}/${r.dv_le_cyl||'-'}/${r.dv_le_axis||'-'}`,
        `₹${Number(r.balance_due || 0).toFixed(2)}`,
      ])
    });
    doc.save(`Detailed_Sales_${filters.from}.pdf`);
  };

  const inputCls = "border p-2 rounded text-xs w-full outline-none focus:border-teal-500";
  const labelCls = "text-[10px] font-bold text-slate-500 uppercase mb-1 block";

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-teal-600 min-h-screen">

      {/* ── Title ── */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-black text-teal-700 uppercase">Detailed Sales Report</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">Filter by date, product, customer, mobile or doctor</p>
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
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
        {[
          { label: 'Total Items',     value: totalQty,        color: 'text-slate-700',  bg: 'bg-slate-100', prefix: '',  raw: true },
          { label: 'Total Sale',      value: totalSale,       color: 'text-green-700',  bg: 'bg-green-50',  prefix: '₹' },
          { label: 'Total Discount',  value: totalDiscount,   color: 'text-orange-600', bg: 'bg-orange-50', prefix: '₹' },
          { label: 'Cash Collected',  value: totalCash + totalFinalCash,
                                                              color: 'text-blue-700',   bg: 'bg-blue-50',   prefix: '₹' },
          { label: 'Online Collected',value: totalOnline + totalFinalOnline,
                                                              color: 'text-purple-700', bg: 'bg-purple-50', prefix: '₹' },
          { label: 'Total Collected', value: totalCollected,  color: 'text-teal-700',   bg: 'bg-teal-50',   prefix: '₹' },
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
              <th className="p-2 whitespace-nowrap">Product</th>
              <th className="p-2 whitespace-nowrap">Type</th>
              <th className="p-2 whitespace-nowrap">Brand</th>
              <th className="p-2 whitespace-nowrap">Lens/Index</th>
              <th className="p-2 text-center whitespace-nowrap">Qty</th>
              <th className="p-2 text-right whitespace-nowrap">Rate ₹</th>
              <th className="p-2 text-right whitespace-nowrap">Disc ₹</th>
              <th className="p-2 text-right whitespace-nowrap">Sale ₹</th>
              <th className="p-2 text-right whitespace-nowrap">Total ₹</th>
              <th className="p-2 whitespace-nowrap">DV RE</th>
              <th className="p-2 whitespace-nowrap">DV LE</th>
              <th className="p-2 whitespace-nowrap">Payment</th>
              <th className="p-2 text-right whitespace-nowrap">Balance ₹</th>
              <th className="p-2 text-center whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="19" className="p-10 text-center text-teal-600 font-bold">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan="19" className="p-10 text-center text-slate-400 italic">No records found. Adjust filters and click Search.</td></tr>
            ) : (
              rows.map((r, idx) => {
                const balDue = Number(r.balance_due || 0);
                const hasFinal = Number(r.final_cash || 0) + Number(r.final_online_cash || 0) > 0;
                return (
                  <tr key={r.id}
                    className={`border-b transition hover:bg-teal-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                    <td className="p-2 whitespace-nowrap text-slate-500">{r.transaction_date}</td>
                    <td className="p-2 font-mono font-bold text-teal-700 whitespace-nowrap">
                      #{r.invoice_number || r.transaction_id}
                    </td>
                    <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">
                      {r.account_name || 'Guest'}
                      {r.age ? <span className="ml-1 text-[9px] text-slate-400 font-normal">({r.age}y)</span> : ''}
                    </td>
                    <td className="p-2 font-mono text-slate-500 whitespace-nowrap">{r.bill_number || '-'}</td>
                    <td className="p-2 text-red-600 font-bold whitespace-nowrap text-[10px]">
                      {r.refer_name ? `Dr. ${r.refer_name}` : '-'}
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <div className="font-bold text-blue-700 uppercase">{r.product_name}</div>
                      <div className="text-[9px] text-slate-400">[{r.product_code}]</div>
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        r.product_type === 'Lens'         ? 'bg-purple-100 text-purple-700' :
                        r.product_type === 'Frame'        ? 'bg-blue-100 text-blue-700' :
                        r.product_type === 'Contact Lens' ? 'bg-pink-100 text-pink-700' :
                        r.product_type === 'Sunglasses'   ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-slate-100 text-slate-600'
                      }`}>{r.product_type}</span>
                    </td>
                    <td className="p-2 text-slate-600 whitespace-nowrap">{r.brand || '-'}</td>
                    <td className="p-2 whitespace-nowrap text-[10px]">
                      {r.lens_type && <div className="text-teal-600 font-bold">{r.lens_type}</div>}
                      {r.refractive_index && <div className="text-slate-400">{r.refractive_index}</div>}
                      {!r.lens_type && !r.refractive_index && '-'}
                    </td>
                    <td className="p-2 text-center font-bold">{Math.abs(r.quantity)}</td>
                    <td className="p-2 text-right font-bold text-slate-600">
                      ₹{Number(r.rate || r.sale_price || 0).toFixed(2)}
                    </td>
                    <td className="p-2 text-right text-orange-600 font-bold">
                      {Number(r.disc_amt || 0) > 0 ? `₹${Number(r.disc_amt).toFixed(2)}` : '-'}
                    </td>
                    <td className="p-2 text-right font-bold text-slate-700">
                      ₹{Number(r.sale_price || 0).toFixed(2)}
                    </td>
                    <td className="p-2 text-right font-black text-green-700 whitespace-nowrap">
                      ₹{Number(r.line_total || 0).toFixed(2)}
                    </td>
                    <td className="p-2 text-[10px] whitespace-nowrap font-mono text-slate-500">
                      {(r.dv_re_sph || r.dv_re_cyl || r.dv_re_axis)
                        ? `${r.dv_re_sph||'-'}/${r.dv_re_cyl||'-'}/${r.dv_re_axis||'-'}` : '-'}
                    </td>
                    <td className="p-2 text-[10px] whitespace-nowrap font-mono text-slate-500">
                      {(r.dv_le_sph || r.dv_le_cyl || r.dv_le_axis)
                        ? `${r.dv_le_sph||'-'}/${r.dv_le_cyl||'-'}/${r.dv_le_axis||'-'}` : '-'}
                    </td>

                    {/* ── Payment column — shows initial + final ── */}
                    <td className="p-2 whitespace-nowrap text-[10px]">
                      {Number(r.cash || 0) > 0 &&
                        <div className="text-green-600 font-bold">💵 ₹{Number(r.cash).toFixed(2)}</div>}
                      {Number(r.online_cash || 0) > 0 &&
                        <div className="text-blue-600 font-bold">
                          📱 ₹{Number(r.online_cash).toFixed(2)}
                          {r.online_payment_mode && <span className="text-slate-400 ml-1">({r.online_payment_mode})</span>}
                        </div>}
                      {hasFinal && (
                        <div className="mt-0.5 border-t border-dashed border-amber-300 pt-0.5">
                          {Number(r.final_cash || 0) > 0 &&
                            <div className="text-amber-700 font-bold">💵 ₹{Number(r.final_cash).toFixed(2)} <span className="text-amber-400 font-normal text-[9px]">final</span></div>}
                          {Number(r.final_online_cash || 0) > 0 &&
                            <div className="text-amber-600 font-bold">
                              📱 ₹{Number(r.final_online_cash).toFixed(2)}
                              {r.final_online_payment_mode && <span className="text-slate-400 ml-1">({r.final_online_payment_mode})</span>}
                              <span className="text-amber-400 font-normal text-[9px] ml-1">final</span>
                            </div>}
                          {r.final_payment_date &&
                            <div className="text-slate-400 text-[9px]">{r.final_payment_date}</div>}
                        </div>
                      )}
                    </td>

                    {/* ── Balance Due column ── */}
                    <td className="p-2 text-right whitespace-nowrap">
                      {balDue > 0.005
                        ? <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-red-50 text-red-700 border border-red-200 font-bold">₹{balDue.toFixed(2)}</span>
                        : <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-green-50 text-green-700 border border-green-200 font-bold">Paid ✓</span>}
                    </td>

                    <td className="p-2 text-center whitespace-nowrap">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => sendSMS(r)}
                          className="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-green-600 hover:text-white transition">
                          SMS
                        </button>
                        <button onClick={() => navigate(`/print-invoice/${r.transaction_id}`)}
                          className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                          Print
                        </button>
                        <button onClick={() => navigate(`/order-panel/${r.transaction_id}`)}
                          className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-amber-600 hover:text-white transition">
                          Edit
                        </button>
                        <button onClick={() => deleteSale(r.transaction_id)}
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
                <td colSpan="9" className="p-2 text-right uppercase text-slate-400 text-[10px]">
                  Totals ({rows.length} rows):
                </td>
                <td className="p-2 text-center">{totalQty}</td>
                <td className="p-2"></td>
                <td className="p-2 text-right text-orange-300">₹{totalDiscount.toFixed(2)}</td>
                <td className="p-2"></td>
                <td className="p-2 text-right text-green-300">₹{totalSale.toFixed(2)}</td>
                <td colSpan="2" className="p-2"></td>
                <td className="p-2 text-[10px]">
                  <div className="text-green-300">💵 ₹{(totalCash + totalFinalCash).toFixed(2)}</div>
                  <div className="text-blue-300">📱 ₹{(totalOnline + totalFinalOnline).toFixed(2)}</div>
                </td>
                <td className="p-2 text-right text-[10px] text-slate-300">
                  Total: ₹{totalCollected.toFixed(2)}
                </td>
                <td className="p-2"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}