import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import API_BASE_URL from '../config';

export default function DetailedPurchaseReport() {
    const navigate = useNavigate();
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    from:     new Date().toISOString().split('T')[0],
    to:       new Date().toISOString().split('T')[0],
    supplier: '',
    bill:     '',
    product:  '',
    brand:    ''
  });

  // ── Summary totals ──
  const totalQty      = rows.reduce((s, r) => s + Math.abs(Number(r.quantity      || 0)), 0);
  const totalPurchase = rows.reduce((s, r) => s + Number(r.line_total             || 0), 0);
  const totalMRP      = rows.reduce((s, r) => s + Number(r.sale_price || 0) * Math.abs(Number(r.quantity || 0)), 0);
  const totalProfit   = totalMRP - totalPurchase;

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action:   'get_detailed_purchase_report',
        from:     filters.from,
        to:       filters.to,
        supplier: filters.supplier,
        bill:     filters.bill,
        product:  filters.product,
        brand:    filters.brand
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
const deleteTransaction = async (id) => {
  if (window.confirm("Are you sure you want to delete this purchase?")) {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=delete_transaction&id=${id}`);
      alert(res.data.message);
      fetchReport();
    } catch (err) { alert("Error deleting"); }
  }
};
  const upd = (k, v) => setFilters(p => ({ ...p, [k]: v }));

  // ── Export Excel ──
  const exportExcel = () => {
    const data = rows.map(r => ({
      'Date':           r.transaction_date,
      'Bill No':        r.bill_number || '-',
      'Supplier':       r.account_name,
      'GST No':         r.gst_number || '-',
      'Product':        r.product_name,
      'Code':           r.product_code,
      'Brand':          r.brand || '-',
      'Type':           r.product_type,
      'Lens Type':      r.lens_type || '-',
      'Index':          r.refractive_index || '-',
      'Color':          r.color || '-',
      'Size':           r.size || '-',
      'Material':       r.material || '-',
      'Shape':          r.shape || '-',
      'Gender':         r.gender || '-',
      'Barcode':        r.barcode || '-',
      'Qty':            r.quantity,
      'Purchase Price': r.purchase_price,
      'MRP':            r.sale_price,
      'Line Total':     r.line_total,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Detailed Purchase');
    XLSX.writeFile(wb, `Detailed_Purchase_${filters.from}_${filters.to}.xlsx`);
  };

  // ── Export PDF ──
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text('DETAILED PURCHASE REPORT', 14, 14);
    doc.setFontSize(8);
    doc.text(`Period: ${filters.from} to ${filters.to}`, 14, 20);

    doc.autoTable({
      startY: 24,
      theme: 'grid',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [30, 58, 138] },
      head: [[
        'Date', 'Bill No', 'Supplier', 'Product', 'Code',
        'Type', 'Brand', 'Lens/Index', 'Color', 'Size',
        'Qty', 'Purchase ₹', 'MRP ₹', 'Total ₹'
      ]],
      body: rows.map(r => [
        r.transaction_date,
        r.bill_number || '-',
        (r.account_name || '').toUpperCase(),
        r.product_name,
        r.product_code,
        r.product_type,
        r.brand || '-',
        [r.lens_type, r.refractive_index].filter(Boolean).join(' / ') || '-',
        r.color  || '-',
        r.size   || '-',
        Math.abs(r.quantity),
        `₹${Number(r.purchase_price).toFixed(2)}`,
        `₹${Number(r.sale_price).toFixed(2)}`,
        `₹${Number(r.line_total).toFixed(2)}`,
      ])
    });
    doc.save(`Detailed_Purchase_${filters.from}.pdf`);
  };

  const inputCls = "border p-2 rounded text-xs w-full outline-none focus:border-blue-500";
  const labelCls = "text-[10px] font-bold text-slate-500 uppercase mb-1 block";

  const typeBadge = (type) => {
    const map = {
      'Lens':         'bg-purple-100 text-purple-700',
      'Frame':        'bg-blue-100 text-blue-700',
      'Contact Lens': 'bg-pink-100 text-pink-700',
      'Sunglasses':   'bg-yellow-100 text-yellow-700',
    };
    return map[type] || 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-blue-700 min-h-screen">

      {/* ── Title ── */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-black text-blue-800 uppercase">Detailed Purchase Report</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Filter by date, supplier, bill number, product or brand
          </p>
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
          <label className={labelCls}>Supplier Name</label>
          <input className={inputCls} placeholder="Search supplier..."
            value={filters.supplier} onChange={e => upd('supplier', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Bill Number</label>
          <input className={inputCls} placeholder="Search bill no..."
            value={filters.bill} onChange={e => upd('bill', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Product / Code</label>
          <input className={inputCls} placeholder="Search product..."
            value={filters.product} onChange={e => upd('product', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Brand</label>
          <input className={inputCls} placeholder="Search brand..."
            value={filters.brand} onChange={e => upd('brand', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div className="flex flex-col justify-end">
          <button onClick={fetchReport} disabled={loading}
            className="bg-blue-700 text-white py-2 rounded font-bold text-xs hover:bg-blue-800 transition disabled:opacity-50">
            {loading ? 'Loading...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Total Items',     value: totalQty,      color: 'text-slate-700',  bg: 'bg-slate-100', prefix: '',  dec: false },
          { label: 'Purchase Cost',   value: totalPurchase, color: 'text-red-700',    bg: 'bg-red-50',    prefix: '₹', dec: true  },
          { label: 'MRP Value',       value: totalMRP,      color: 'text-green-700',  bg: 'bg-green-50',  prefix: '₹', dec: true  },
          { label: 'Potential Profit',value: totalProfit,   color: 'text-blue-700',   bg: 'bg-blue-50',   prefix: '₹', dec: true  },
        ].map(c => (
          <div key={c.label} className={`${c.bg} rounded p-3 border`}>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{c.label}</p>
            <p className={`text-lg font-black ${c.color}`}>
              {c.prefix}{c.dec ? c.value.toFixed(2) : c.value}
            </p>
          </div>
        ))}
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto border rounded">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-800 text-white uppercase sticky top-0">
            <tr>
              <th className="p-2 whitespace-nowrap">Date</th>
              <th className="p-2 whitespace-nowrap">Bill No</th>
              <th className="p-2 whitespace-nowrap">Supplier</th>
              <th className="p-2 whitespace-nowrap">Product</th>
              <th className="p-2 whitespace-nowrap">Code</th>
              <th className="p-2 whitespace-nowrap">Type</th>
              <th className="p-2 whitespace-nowrap">Brand</th>
              <th className="p-2 whitespace-nowrap">Lens / Index</th>
              <th className="p-2 whitespace-nowrap">Color</th>
              <th className="p-2 whitespace-nowrap">Size</th>
              <th className="p-2 whitespace-nowrap">Material</th>
              <th className="p-2 whitespace-nowrap">Barcode</th>
              <th className="p-2 text-center whitespace-nowrap">Qty</th>
              <th className="p-2 text-right whitespace-nowrap">Purchase ₹</th>
              <th className="p-2 text-right whitespace-nowrap">MRP ₹</th>
              <th className="p-2 text-right whitespace-nowrap">Total ₹</th> 
              <th className="p-2 text-center whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="16" className="p-10 text-center text-blue-600 font-bold">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan="17" className="p-10 text-center text-slate-400 italic">
                  No records found. Adjust filters and click Search.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={r.id}
                  className={`border-b hover:bg-blue-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                  <td className="p-2 whitespace-nowrap text-slate-500">{r.transaction_date}</td>
                  <td className="p-2 font-mono font-bold text-blue-700 whitespace-nowrap">
                    {r.bill_number || <span className="text-slate-300 font-normal italic">-</span>}
                  </td>
                  <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">
                    {r.account_name || 'MANUAL'}
                    {r.gst_number
                      ? <div className="text-[9px] text-slate-400 font-normal">GST: {r.gst_number}</div>
                      : null}
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    <div className="font-bold text-blue-800 uppercase">{r.product_name}</div>
                  </td>
                  <td className="p-2 font-mono text-slate-500 whitespace-nowrap text-[10px]">
                    [{r.product_code}]
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${typeBadge(r.product_type)}`}>
                      {r.product_type}
                    </span>
                  </td>
                  <td className="p-2 text-slate-600 whitespace-nowrap">{r.brand || '-'}</td>
                  <td className="p-2 whitespace-nowrap text-[10px]">
                    {r.lens_type
                      ? <div className="text-teal-600 font-bold">{r.lens_type}</div>
                      : null}
                    {r.refractive_index
                      ? <div className="text-slate-400">{r.refractive_index}</div>
                      : null}
                    {!r.lens_type && !r.refractive_index ? '-' : null}
                  </td>
                  <td className="p-2 whitespace-nowrap text-slate-500">{r.color  || '-'}</td>
                  <td className="p-2 whitespace-nowrap text-slate-500">{r.size   || '-'}</td>
                  <td className="p-2 whitespace-nowrap text-slate-500">{r.material || '-'}</td>
                  <td className="p-2 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                    {r.barcode || '-'}
                  </td>
                  <td className="p-2 text-center font-bold">{Math.abs(r.quantity)}</td>
                  <td className="p-2 text-right font-bold text-red-700 whitespace-nowrap">
                    ₹{Number(r.purchase_price || 0).toFixed(2)}
                  </td>
                  <td className="p-2 text-right font-bold text-green-700 whitespace-nowrap">
                    ₹{Number(r.sale_price || 0).toFixed(2)}
                  </td>
                  <td className="p-2 text-right font-black text-blue-800 whitespace-nowrap">
                    ₹{Number(r.line_total || 0).toFixed(2)}
                  </td>
                  <td className="p-2 text-center whitespace-nowrap">
  <div className="flex gap-1 justify-center">
    <button
      onClick={() => navigate(`/print-purchase/${r.transaction_id}`)}
      className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-slate-800 hover:text-white transition"
    >
      Print
    </button>
    <button
      onClick={() => navigate(`/purchase-entry/${r.transaction_id}`)}
      className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition"
    >
      Edit
    </button>
    <button
      onClick={() => deleteTransaction(r.transaction_id)}
      className="bg-red-100 text-red-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-red-600 hover:text-white transition"
    >
      Delete
    </button>
  </div>
</td>
                </tr>
              ))
            )}
          </tbody>

          {/* ── Footer totals ── */}
          {rows.length > 0 && (
            <tfoot className="bg-slate-800 text-white font-black text-xs sticky bottom-0">
              <tr>
                <td colSpan="12" className="p-2 text-right text-slate-400 uppercase">
                  Totals ({rows.length} rows):
                </td>
                <td className="p-2 text-center">{totalQty}</td>
                <td className="p-2 text-right text-red-300">
                  ₹{totalPurchase.toFixed(2)}
                </td>
                <td className="p-2 text-right text-green-300">
                  ₹{totalMRP.toFixed(2)}
                </td>
                <td className="p-2 text-right text-blue-300">
                  ₹{totalPurchase.toFixed(2)}
                </td>
                 <td colSpan="1"></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}