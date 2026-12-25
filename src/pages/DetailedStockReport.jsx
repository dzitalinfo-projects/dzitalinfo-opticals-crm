import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const PRODUCT_TYPE_COLORS = {
  Frame:         { bg: 'bg-blue-100',   text: 'text-blue-800',   dot: 'bg-blue-500' },
  Lens:          { bg: 'bg-purple-100', text: 'text-purple-800', dot: 'bg-purple-500' },
  'Contact Lens':{ bg: 'bg-pink-100',   text: 'text-pink-800',   dot: 'bg-pink-500' },
  Sunglasses:    { bg: 'bg-amber-100',  text: 'text-amber-800',  dot: 'bg-amber-500' },
  Solutions:     { bg: 'bg-teal-100',   text: 'text-teal-800',   dot: 'bg-teal-500' },
  Others:        { bg: 'bg-slate-100',  text: 'text-slate-700',  dot: 'bg-slate-400' },
};

function getTypeColor(type) {
  return PRODUCT_TYPE_COLORS[type] || PRODUCT_TYPE_COLORS['Others'];
}

function StockBadge({ qty }) {
  if (qty <= 0)  return <span className="px-2 py-0.5 rounded-full text-[15px] font-black border border-red-400 text-red-600 bg-red-50">OUT</span>;
  if (qty <= 3)  return <span className="px-2 py-0.5 rounded-full text-[15px] font-black border border-amber-400 text-amber-700 bg-amber-50">LOW</span>;
  return              <span className="px-2 py-0.5 rounded-full text-[15px] font-black border border-green-400 text-green-700 bg-green-50">OK</span>;
}

export default function DetailedStockReport() {
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(false);
  const [search, setSearch]     = useState('');
  const [typeFilter, setType]   = useState('ALL');
  const [sortBy, setSortBy]     = useState('product_code');
  const [sortDir, setSortDir]   = useState('asc');
  const [stockFilter, setStock] = useState('ALL'); // ALL | OUT | LOW | OK

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_detailed_stock_report`);
      setData(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // ── Filter + Sort ──────────────────────────────────────────────
  const filtered = data
    .filter(r => {
      const q = search.toLowerCase();
      const matchSearch = !q ||
        (r.product_code  || '').toLowerCase().includes(q) ||
        (r.name          || '').toLowerCase().includes(q) ||
        (r.brand         || '').toLowerCase().includes(q) ||
        (r.product_type  || '').toLowerCase().includes(q) ||
        (r.color         || '').toLowerCase().includes(q) ||
        (r.size          || '').toLowerCase().includes(q);
      const matchType  = typeFilter === 'ALL' || r.product_type === typeFilter;
      const qty = Number(r.current_stock || 0);
      const matchStock =
        stockFilter === 'ALL' ? true :
        stockFilter === 'OUT' ? qty <= 0 :
        stockFilter === 'LOW' ? qty > 0 && qty <= 3 :
        qty > 3;
      return matchSearch && matchType && matchStock;
    })
    .sort((a, b) => {
      let va = a[sortBy] ?? '';
      let vb = b[sortBy] ?? '';
      if (['current_stock','purchase_price','sale_price','total_purchase_value'].includes(sortBy)) {
        va = Number(va); vb = Number(vb);
      } else {
        va = String(va).toLowerCase(); vb = String(vb).toLowerCase();
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1  : -1;
      return 0;
    });

  const uniqueTypes = ['ALL', ...new Set(data.map(r => r.product_type).filter(Boolean))];

  // ── Totals ─────────────────────────────────────────────────────
  const totalItems    = filtered.length;
  const totalQty      = filtered.reduce((s, r) => s + Number(r.current_stock || 0), 0);
  const totalPurchVal = filtered.reduce((s, r) => s + Number(r.total_purchase_value || 0), 0);
  const totalSaleVal  = filtered.reduce((s, r) => s + Number(r.total_sale_value || 0), 0);
  const outOfStock    = filtered.filter(r => Number(r.current_stock) <= 0).length;
  const lowStock      = filtered.filter(r => Number(r.current_stock) > 0 && Number(r.current_stock) <= 3).length;

  // ── Sort handler ───────────────────────────────────────────────
  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('asc'); }
  };
  const SortIcon = ({ col }) => sortBy !== col ? <span className="text-slate-400 ml-0.5">↕</span>
    : sortDir === 'asc' ? <span className="text-blue-500 ml-0.5">↑</span>
    : <span className="text-blue-500 ml-0.5">↓</span>;

  // ── Export Excel ───────────────────────────────────────────────
  const exportExcel = () => {
    const rows = filtered.map(r => ({
      'Product Code':    r.product_code,
      'Name':            r.name,
      'Type':            r.product_type,
      'Brand':           r.brand,
      'Color':           r.color,
      'Size':            r.size,
      'Material':        r.material,
      'Shape':           r.shape,
      'Stock':           r.current_stock,
      'Purchase Price':  r.purchase_price,
      'Sale Price':      r.sale_price,
      'Purchase Value':  r.total_purchase_value,
      'Sale Value':      r.total_sale_value,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stock');
    XLSX.writeFile(wb, `Detailed_Stock_${new Date().toLocaleDateString('en-IN').replace(/\//g,'-')}.xlsx`);
  };

  // ── Export PDF ─────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text('Detailed Stock Inventory Report', 14, 14);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()} | Total Items: ${totalItems} | Total Qty: ${totalQty}`, 14, 21);
    autoTable(doc, {
      startY: 26,
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      head: [['Code','Name','Type','Brand','Color','Size','Stock','Pur.Price','Sale Price','Pur.Value','Sale Value']],
      body: filtered.map(r => [
        r.product_code, r.name, r.product_type, r.brand, r.color, r.size,
        r.current_stock,
        `₹${Number(r.purchase_price||0).toFixed(2)}`,
        `₹${Number(r.sale_price||0).toFixed(2)}`,
        `₹${Number(r.total_purchase_value||0).toFixed(2)}`,
        `₹${Number(r.total_sale_value||0).toFixed(2)}`,
      ]),
    });
    doc.save('Detailed_Stock_Report.pdf');
  };

  // ── Print ──────────────────────────────────────────────────────
  const printReport = () => {
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>Detailed Stock Report</title>
    <style>
      body{font-family:Arial;font-size:10px;margin:12px}
      h2{font-size:13px;margin-bottom:2px}p{font-size:9px;color:#666;margin-bottom:8px}
      table{width:100%;border-collapse:collapse}
      th{background:#1e3a8a;color:#fff;padding:5px 4px;text-align:left;font-size:9px}
      td{padding:4px;border-bottom:1px solid #e2e8f0;font-size:9px}
      tr:nth-child(even){background:#f8fafc}
      tfoot td{background:#1e3a8a;color:#fff;font-weight:bold;padding:5px 4px}
      .out{color:#ef4444;font-weight:bold}.low{color:#d97706;font-weight:bold}.ok{color:#16a34a}
      .text-right{text-align:right}
    </style></head><body>
    <h2>DETAILED STOCK INVENTORY REPORT</h2>
    <p>Generated: ${new Date().toLocaleString()} | Items: ${totalItems} | Total Qty: ${totalQty} | Purchase Value: ₹${totalPurchVal.toFixed(2)} | Sale Value: ₹${totalSaleVal.toFixed(2)}</p>
    <table><thead><tr>
      <th>#</th><th>Code</th><th>Name</th><th>Type</th><th>Brand</th><th>Color</th><th>Size</th>
      <th class="text-right">Stock</th><th class="text-right">Pur.₹</th><th class="text-right">Sale₹</th>
      <th class="text-right">Pur.Val</th><th class="text-right">Sale Val</th>
    </tr></thead><tbody>
    ${filtered.map((r, i) => {
      const qty = Number(r.current_stock || 0);
      const cls = qty <= 0 ? 'out' : qty <= 3 ? 'low' : 'ok';
      return `<tr>
        <td>${i + 1}</td>
        <td><b>${r.product_code || '-'}</b></td>
        <td>${r.name || '-'}</td>
        <td>${r.product_type}</td>
        <td>${r.brand || '-'}</td>
        <td>${r.color || '-'}</td>
        <td>${r.size || '-'}</td>
        <td class="text-right ${cls}"><b>${qty}</b></td>
        <td class="text-right">₹${Number(r.purchase_price||0).toFixed(2)}</td>
        <td class="text-right">₹${Number(r.sale_price||0).toFixed(2)}</td>
        <td class="text-right">₹${Number(r.total_purchase_value||0).toFixed(2)}</td>
        <td class="text-right">₹${Number(r.total_sale_value||0).toFixed(2)}</td>
      </tr>`;
    }).join('')}
    </tbody><tfoot><tr>
      <td colspan="7" class="text-right">TOTAL (${totalItems} items)</td>
      <td class="text-right">${totalQty}</td>
      <td colspan="2"></td>
      <td class="text-right">₹${totalPurchVal.toFixed(2)}</td>
      <td class="text-right">₹${totalSaleVal.toFixed(2)}</td>
    </tr></tfoot></table></body></html>`);
    win.document.close(); win.focus(); win.print(); win.close();
  };

  return (
    <div className="p-3 bg-slate-50 min-h-screen">

      {/* ── Header ── */}
      <div className="bg-white rounded-lg shadow-sm border-t-4 border-indigo-700 p-4 mb-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h2 className="text-xl font-black text-slate-800">📦 Detailed Stock Report</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Product-wise inventory with purchase & sale value</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={exportExcel} className="bg-green-700 hover:bg-green-800 text-white px-3 py-1.5 rounded text-xs font-bold transition">Excel 📗</button>
            <button onClick={exportPDF}   className="bg-red-700   hover:bg-red-800   text-white px-3 py-1.5 rounded text-xs font-bold transition">PDF 📕</button>
            <button onClick={printReport} className="bg-slate-700 hover:bg-slate-800 text-white px-3 py-1.5 rounded text-xs font-bold transition">Print 🖨️</button>
            <button onClick={fetchData}   className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded text-xs font-bold transition">↻ Refresh</button>
          </div>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-3">
        {[
          { label: 'Total SKUs',    value: totalItems,                 color: 'bg-indigo-600' },
          { label: 'Total Qty',     value: totalQty,                   color: 'bg-blue-600' },
          { label: 'Out of Stock',  value: outOfStock,                 color: 'bg-red-600' },
          { label: 'Low Stock',     value: lowStock,                   color: 'bg-amber-500' },
          { label: 'Pur. Value',    value: `₹${(totalPurchVal/1000).toFixed(1)}K`, color: 'bg-slate-700' },
          { label: 'Sale Value',    value: `₹${(totalSaleVal/1000).toFixed(1)}K`,  color: 'bg-green-700' },
        ].map(c => (
          <div key={c.label} className={`${c.color} text-white rounded-lg p-3 shadow-sm`}>
            <div className="text-[10px] font-bold uppercase opacity-80">{c.label}</div>
            <div className="text-lg font-black mt-0.5">{c.value}</div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white rounded-lg shadow-sm border p-3 mb-3 flex flex-wrap gap-2 items-center">
        <input
          type="text"
          placeholder="🔍 Search code, name, brand, color..."
          className="flex-1 min-w-[200px] border p-2 rounded text-xs outline-indigo-500"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border p-2 rounded text-xs outline-indigo-500 font-bold"
          value={typeFilter}
          onChange={e => setType(e.target.value)}
        >
          {uniqueTypes.map(t => <option key={t} value={t}>{t === 'ALL' ? 'All Types' : t}</option>)}
        </select>
        <select
          className="border p-2 rounded text-xs outline-indigo-500 font-bold"
          value={stockFilter}
          onChange={e => setStock(e.target.value)}
        >
          <option value="ALL">All Stock</option>
          <option value="OUT">Out of Stock</option>
          <option value="LOW">Low Stock (≤3)</option>
          <option value="OK">In Stock</option>
        </select>
        <span className="text-[11px] text-slate-400 font-mono">{filtered.length} records</span>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">Loading stock data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="bg-slate-800 text-white uppercase tracking-tight sticky top-0">
                <tr>
                  <th className="p-2 w-8 text-center">#</th>
                  {[
                    { key: 'product_code',          label: 'Code' },
                    { key: 'name',                   label: 'Product Name' },
                    { key: 'product_type',           label: 'Type' },
                    { key: 'brand',                  label: 'Brand' },
                    { key: 'color',                  label: 'Color' },
                    { key: 'size',                   label: 'Size' },
                    { key: 'material',               label: 'Material' },
                    { key: 'current_stock',          label: 'Stock' },
                    { key: 'purchase_price',         label: 'Pur.₹' },
                    { key: 'sale_price',             label: 'Sale₹' },
                    { key: 'total_purchase_value',   label: 'Pur.Val' },
                    { key: 'total_sale_value',       label: 'Sale Val' },
                  ].map(col => (
                    <th
                      key={col.key}
                      className="p-2 cursor-pointer hover:bg-slate-700 transition select-none whitespace-nowrap"
                      onClick={() => handleSort(col.key)}
                    >
                      {col.label}<SortIcon col={col.key} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="13" className="p-8 text-center text-slate-400 italic">
                      No records found.
                    </td>
                  </tr>
                )}
                {filtered.map((row, idx) => {
                  const c   = getTypeColor(row.product_type);
                  const qty = Number(row.current_stock || 0);
                  return (
                    <tr key={idx} className={`border-b hover:bg-indigo-50 transition ${qty <= 0 ? 'bg-red-50/40' : qty <= 3 ? 'bg-amber-50/40' : ''}`}>
                      <td className="p-2 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="p-2 font-mono font-bold text-blue-700">{row.product_code || <span className="text-slate-300">—</span>}</td>
                      <td className="p-2">
                        <div className="font-bold text-slate-800 uppercase">{row.name || '—'}</div>
                        {row.model_name && <div className="text-[9px] text-slate-400">{row.model_name}</div>}
                      </td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${c.bg} ${c.text}`}>
                          <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${c.dot}`}></span>
                          {row.product_type}
                        </span>
                      </td>
                      <td className="p-2 text-slate-600 uppercase text-[10px] font-medium">{row.brand || '—'}</td>
                      <td className="p-2 text-slate-500">{row.color || '—'}</td>
                      <td className="p-2 text-slate-500">{row.size || '—'}</td>
                      <td className="p-2 text-slate-500">{row.material || '—'}</td>
                      <td className="p-2 text-center">
                        <div className="flex items-center gap-1 justify-center">
                          <span className={`font-black text-sm ${qty <= 0 ? 'text-red-600' : qty <= 3 ? 'text-amber-600' : 'text-slate-800'}`}>{qty}</span>
                          <StockBadge qty={qty} />
                        </div>
                      </td>
                      <td className="p-2 text-right font-medium text-slate-700">₹{Number(row.purchase_price || 0).toFixed(2)}</td>
                      <td className="p-2 text-right font-bold text-green-700">₹{Number(row.sale_price || 0).toFixed(2)}</td>
                      <td className="p-2 text-right text-slate-600 font-mono">₹{Number(row.total_purchase_value || 0).toFixed(2)}</td>
                      <td className="p-2 text-right font-bold text-indigo-700 font-mono">₹{Number(row.total_sale_value || 0).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-800 text-white font-black text-xs">
                    <td colSpan="8" className="p-2 text-right">TOTAL ({totalItems} items)</td>
                    <td className="p-2 text-center">{totalQty}</td>
                    <td colSpan="2"></td>
                    <td className="p-2 text-right font-mono">₹{totalPurchVal.toFixed(2)}</td>
                    <td className="p-2 text-right font-mono">₹{totalSaleVal.toFixed(2)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}