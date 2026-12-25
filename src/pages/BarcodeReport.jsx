import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable'; // Import as a functio
import API_BASE_URL from '../config';

export default function BarcodeReport() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [dates, setDates] = useState({
    from: new Date().toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_barcode_report&from=${dates.from}&to=${dates.to}`);
      setData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch error", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const filtered = data.filter(item => 
    (item.barcode || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- EXCEL EXPORT ---
  const exportExcel = () => {
    try {
      const excelData = filtered.map(item => ({
        Date: item.transaction_date,
        Barcode: item.barcode,
        Item_Name: item.name,
        SKU: item.product_code,
        Brand: item.brand,
        MRP: item.sale_price
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Barcodes");
      XLSX.writeFile(wb, `Barcode_Report_${dates.from}_to_${dates.to}.xlsx`);
    } catch (err) {
      alert("Excel Export Failed");
    }
  };

  // --- PDF EXPORT (Fixed for jsPDF-AutoTable) ---
const exportPDF = () => {
  try {
    const doc = new jsPDF();
    
    doc.setFontSize(16);
    doc.text("BARCODE INVENTORY REPORT", 14, 15);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Period: ${dates.from} to ${dates.to}`, 14, 22);

    const tableColumn = ["Date", "Barcode", "Item Name", "SKU", "MRP"];
    const tableRows = filtered.map(item => [
      item.transaction_date,
      item.barcode,
      (item.name || "").toUpperCase(),
      item.product_code,
      `INR ${parseFloat(item.sale_price || 0).toFixed(2)}`
    ]);

    // ✅ FIX: Use autoTable as a function instead of doc.autoTable
    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59] }, // Slate-800
      styles: { fontSize: 8 },
    });

    doc.save(`Barcode_Report_${dates.from}.pdf`);
  } catch (error) {
    console.error("PDF Export Error:", error);
    alert("Still failing. Try refreshing the page or checking the console.");
  }
};
const printReport = () => {
  const printContent = `
    <html><head><title>Barcode Inventory Report</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 11px; }
      h2 { font-size: 14px; margin-bottom: 4px; }
      p { font-size: 10px; color: #666; margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1e293b; color: white; padding: 6px 4px; text-align: left; font-size: 10px; }
      td { padding: 5px 4px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
      tr:nth-child(even) { background: #f8fafc; }
      tfoot td { background: #1e293b; color: white; font-weight: bold; padding: 6px 4px; }
      .text-right { text-align: right; }
      .text-center { text-align: center; }
      .mono { font-family: monospace; font-weight: bold; color: #1d4ed8; }
    </style></head><body>
    <h2>BARCODE INVENTORY REPORT</h2>
    <p>Period: ${dates.from} to ${dates.to}${searchTerm ? ' | Filter: ' + searchTerm : ''}</p>
    <table>
      <thead><tr>
        <th>Date</th><th>Barcode</th><th>Item Name</th><th>SKU</th><th>Brand</th><th class="text-right">MRP ₹</th>
      </tr></thead>
      <tbody>
        ${filtered.map(item => `<tr>
          <td>${item.transaction_date}</td>
          <td class="mono">${item.barcode}</td>
          <td>
            <b>${(item.name || '').toUpperCase()}</b>
            <div style="font-size:9px;color:#94a3b8;">[${item.product_code}]</div>
          </td>
          <td>${item.product_code}</td>
          <td>${item.brand}</td>
          <td class="text-right">₹${parseFloat(item.sale_price || 0).toFixed(2)}</td>
        </tr>`).join('')}
      </tbody>
      <tfoot><tr>
        <td colspan="5" class="text-right">Total Records: ${filtered.length}</td>
        <td class="text-right">—</td>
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
    <div className="p-4 bg-white rounded shadow border-t-4 border-slate-700 min-h-screen">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Barcode Inventory Report</h2>
        <div className="flex gap-2">
          <button onClick={exportExcel} className="bg-green-700 text-white px-4 py-1.5 rounded text-[10px] font-bold shadow hover:bg-green-800 transition">
            EXCEL 📗
          </button>
          <button onClick={exportPDF} className="bg-red-700 text-white px-4 py-1.5 rounded text-[10px] font-bold shadow hover:bg-red-800 transition">
            PDF 📕
          </button>
          <button onClick={printReport} className="bg-slate-700 text-white px-4 py-1.5 rounded text-[10px] font-bold shadow hover:bg-slate-800 transition">
  Print 🖨️
</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-3 rounded border">
        <div className="flex flex-col">
          <label className="text-[9px] font-bold text-slate-500 uppercase">From Date</label>
          <input type="date" className="border p-2 rounded text-xs outline-none focus:border-blue-500"  style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.from} onChange={e => setDates({...dates, from: e.target.value})} />
        </div>
        <div className="flex flex-col">
          <label className="text-[9px] font-bold text-slate-500 uppercase">To Date</label>
          <input type="date" className="border p-2 rounded text-xs outline-none focus:border-blue-500"   style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.to} onChange={e => setDates({...dates, to: e.target.value})} />
        </div>
        <div className="flex flex-col">
          <label className="text-[9px] font-bold text-slate-500 uppercase">Search Records</label>
          <input placeholder="Barcode or Name..." className="border p-2 rounded text-xs outline-none focus:border-blue-500" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <button 
          onClick={fetchReport} 
          disabled={loading}
          className="mt-auto bg-slate-800 text-white rounded text-xs font-bold h-[34px] hover:bg-slate-900 transition disabled:bg-slate-400"
        >
          {loading ? "FETCHING..." : "FETCH DATA"}
        </button>
      </div>

      <div className="overflow-x-auto border rounded bg-white">
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white uppercase tracking-wider">
              <th className="p-3">Date</th>
              <th className="p-3">Barcode</th>
              <th className="p-3">Item Name</th>
              <th className="p-3">MRP ₹</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="p-10 text-center text-blue-600 font-bold">Loading records...</td></tr>
            ) : filtered.length > 0 ? (
              filtered.map(item => (
                <tr key={item.id} className="border-b hover:bg-slate-50 transition">
                  <td className="p-3 text-slate-600">{item.transaction_date}</td>
                  <td className="p-3 font-mono font-bold text-blue-700 tracking-tighter">{item.barcode}</td>
                  <td className="p-3">
                    <div className="font-bold uppercase text-slate-800">{item.name}</div>
                    <div className="text-[9px] text-slate-400 font-normal">[{item.product_code}] | {item.brand}</div>
                  </td>
                  <td className="p-3 font-bold text-slate-700">₹{parseFloat(item.sale_price || 0).toFixed(2)}</td>
                  <td className="p-3 text-center">
                    <button 
                      onClick={() => navigate(`/print-barcode/${item.id}`)}
                      className="bg-slate-100 border border-slate-200 px-4 py-1 rounded text-[10px] font-bold text-slate-600 hover:bg-slate-800 hover:text-white transition"
                    >
                      PRINT LABEL
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-10 text-center text-slate-400 italic">
                  No barcodes found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}