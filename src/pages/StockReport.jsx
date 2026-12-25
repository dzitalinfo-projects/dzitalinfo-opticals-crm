import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function StockReport() {
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchStock = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api.php?action=get_stock_report`);
      setInventory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Stock Fetch Error", err);
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStock(); }, []);

  // Filter includes Product Code, Description (name), and Brand
  const filteredData = inventory.filter(item => {
    const code = (item?.product_code || '').toLowerCase();
    const name = (item?.name || '').toLowerCase();
    const brand = (item?.brand || '').toLowerCase();
    const search = searchTerm.toLowerCase();
    return code.includes(search) || name.includes(search) || brand.includes(search);
  });

  const exportToExcel = () => {
    const dataToExport = filteredData.map(i => ({
      'Product Code': i?.product_code || '-',
      'Description': i?.name || '-',
      'Brand': i?.brand || '-',
      'Category': i?.product_type || '-',
      'Stock Level': i?.current_stock || 0,
      'Sale Price': Number(i?.last_sale_price || 0).toFixed(2)
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, `Inventory_Status_${new Date().toLocaleDateString()}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Stock Inventory Status", 14, 15);
    autoTable(doc, {
      head: [["Code", "Description", "Type", "Brand", "Available Stock", "Sale Price"]],
      body: filteredData.map(i => [
        i?.product_code || '-',
        i?.name || '-',
        i?.product_type || '-',
        i?.brand || '-',
        i?.current_stock || 0,
        `₹${parseFloat(i?.last_sale_price || 0).toFixed(2)}`
      ]),
      startY: 25,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] }
    });
    doc.save("Stock_Report.pdf");
  };

  const printReport = () => {
    const printContent = `
      <html><head><title>Stock Inventory Report</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; }
        h2 { font-size: 14px; margin-bottom: 4px; }
        p { font-size: 10px; color: #666; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #1e3a8a; color: white; padding: 6px 4px; text-align: left; font-size: 10px; }
        td { padding: 5px 4px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
        tr:nth-child(even) { background: #f8fafc; }
        tfoot td { background: #1e3a8a; color: white; font-weight: bold; padding: 6px 4px; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .badge { padding: 2px 6px; border-radius: 12px; font-weight: bold; font-size: 9px; }
        .out { border: 1px solid #ef4444; color: #ef4444; }
        .low { border: 1px solid #d97706; color: #d97706; }
        .in  { border: 1px solid #16a34a; color: #16a34a; }
      </style></head><body>
      <h2>STOCK INVENTORY REPORT</h2>
      <p>Generated: ${new Date().toLocaleString()}${searchTerm ? ' | Filter: ' + searchTerm : ''}</p>
      <table>
        <thead><tr>
          <th>Product Code</th>
          <th>Description</th>
          <th>Brand</th>
          <th>Category</th>
          <th class="text-center">Stock Level</th>
          <th class="text-right">Sale Price</th>
          <th class="text-center">Status</th>
        </tr></thead>
        <tbody>
          ${filteredData.map(item => `<tr>
            <td><b>${item?.product_code || '-'}</b></td>
            <td>${item?.name || '-'}</td>
            <td>${item?.brand || '-'}</td>
            <td>${item?.product_type || '-'}</td>
            <td class="text-center"><b>${item?.current_stock || 0}</b></td>
            <td class="text-right">₹${parseFloat(item?.last_sale_price || 0).toFixed(2)}</td>
            <td class="text-center">
              ${Number(item?.current_stock || 0) <= 0
                ? '<span class="badge out">OUT OF STOCK</span>'
                : Number(item?.current_stock || 0) <= 5
                  ? '<span class="badge low">LOW STOCK</span>'
                  : '<span class="badge in">IN STOCK</span>'}
            </td>
          </tr>`).join('')}
        </tbody>
        <tfoot><tr>
          <td colspan="4" class="text-right">Totals (${filteredData.length} items):</td>
          <td class="text-center">${filteredData.reduce((s, i) => s + Number(i?.current_stock || 0), 0)}</td>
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

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-md border-t-4 border-indigo-600">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">📦 Stock Inventory</h2>
        <div className="flex gap-2">
          <button onClick={exportToExcel} className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition">Excel 📗</button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-red-800 transition">PDF 📕</button>
          <button onClick={printReport} className="bg-slate-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-slate-800 transition">Print 🖨️</button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 bg-slate-50 p-4 rounded-lg border flex gap-4">
        <input 
          type="text" 
          placeholder="Search Code, Description, or Brand..." 
          className="flex-1 border p-2 rounded text-sm outline-indigo-500" 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
        <button 
          onClick={fetchStock} 
          disabled={loading}
          className="bg-indigo-600 text-white px-6 py-2 rounded font-bold text-sm hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white text-xs uppercase">
              <th className="p-4">Product Code</th>
              <th className="p-4">Description</th>
              <th className="p-4">Brand</th>
              <th className="p-4">Category</th>
              <th className="p-4 text-center">Stock Level</th>
              <th className="p-4 text-right">Sale Price</th>
              <th className="p-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="p-10 text-center text-indigo-600 font-bold">Loading inventory...</td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-10 text-center text-slate-400 italic">No inventory records found.</td>
              </tr>
            ) : (
              filteredData.map((item, idx) => (
                <tr key={idx} className="border-b hover:bg-slate-50 transition text-sm">
                  <td className="p-4 font-bold text-slate-700">{item?.product_code || '-'}</td>
                  <td className="p-4 font-medium text-slate-800">{item?.name || '-'}</td>
                  <td className="p-4 text-slate-500">{item?.brand || '-'}</td>
                  <td className="p-4 text-xs font-medium uppercase">{item?.product_type || '-'}</td>
                  <td className="p-4 text-center">
                    <span className={`px-3 py-1 rounded-full font-bold ${Number(item?.current_stock || 0) <= 5 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      {item?.current_stock ?? 0}
                    </span>
                  </td>
                  <td className="p-4 text-right font-black">₹{parseFloat(item?.last_sale_price || 0).toFixed(2)}</td>
                  <td className="p-4 text-center">
                     {Number(item?.current_stock || 0) <= 0 ? (
                       <span className="text-[10px] font-black text-red-500 border border-red-500 px-2 py-0.5 rounded">OUT OF STOCK</span>
                     ) : Number(item?.current_stock || 0) <= 5 ? (
                       <span className="text-[10px] font-black text-amber-600 border border-amber-600 px-2 py-0.5 rounded uppercase">Low Stock</span>
                     ) : (
                       <span className="text-[10px] font-black text-green-600 border border-green-600 px-2 py-0.5 rounded uppercase">In Stock</span>
                     )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}