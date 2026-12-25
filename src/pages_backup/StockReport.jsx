import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function StockReport() {
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchStock = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_stock_report`);
      setInventory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Stock Fetch Error", err);
    }
  };

  useEffect(() => { fetchStock(); }, []);

  // Filter Logic for Live Search
  const filteredData = inventory.filter(item => 
    item.product_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.brand.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, `Inventory_Status_${new Date().toLocaleDateString()}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Stock Inventory Status", 14, 15);
    autoTable(doc, {
      head: [["Code", "Type", "Brand", "Available Stock", "Sale Price"]],
      body: filteredData.map(i => [i.product_code, i.product_type, i.brand, i.current_stock, i.last_sale_price]),
      startY: 25,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] }
    });
    doc.save("Stock_Report.pdf");
  };

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-md border-t-4 border-indigo-600">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">📦 Stock Inventory</h2>
        <div className="flex gap-2">
          <button onClick={exportToExcel} className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition">Excel 📗</button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-red-800 transition">PDF 📕</button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 bg-slate-50 p-4 rounded-lg border flex gap-4">
        <input 
          type="text" 
          placeholder="Search Code or Brand..." 
          className="flex-1 border p-2 rounded text-sm outline-indigo-500" 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
        <button onClick={fetchStock} className="bg-indigo-600 text-white px-6 py-2 rounded font-bold text-sm hover:bg-indigo-700">Refresh</button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white text-xs uppercase">
              <th className="p-4">Product Code</th>
              <th className="p-4">Brand</th>
              <th className="p-4">Category</th>
              <th className="p-4 text-center">Stock Level</th>
              <th className="p-4 text-right">Sale Price</th>
              <th className="p-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item, idx) => (
              <tr key={idx} className="border-b hover:bg-slate-50 transition text-sm">
                <td className="p-4 font-bold text-slate-700">{item.product_code}</td>
                <td className="p-4 text-slate-500">{item.brand}</td>
                <td className="p-4 text-xs font-medium uppercase">{item.product_type}</td>
                <td className="p-4 text-center">
                  <span className={`px-3 py-1 rounded-full font-bold ${Number(item.current_stock) <= 5 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                    {item.current_stock}
                  </span>
                </td>
                <td className="p-4 text-right font-black">₹{parseFloat(item.last_sale_price).toFixed(2)}</td>
                <td className="p-4 text-center">
                   {Number(item.current_stock) <= 0 ? (
                     <span className="text-[10px] font-black text-red-500 border border-red-500 px-2 py-0.5 rounded">OUT OF STOCK</span>
                   ) : Number(item.current_stock) <= 5 ? (
                     <span className="text-[10px] font-black text-amber-600 border border-amber-600 px-2 py-0.5 rounded uppercase">Low Stock</span>
                   ) : (
                     <span className="text-[10px] font-black text-green-600 border border-green-600 px-2 py-0.5 rounded uppercase">In Stock</span>
                   )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}