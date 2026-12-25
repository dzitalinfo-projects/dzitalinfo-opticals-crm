import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable'; // Import to inject autoTable into jsPDF
import * as XLSX from 'xlsx';
import API_BASE_URL from '../config';

export default function PurchaseReport() {
  const [report, setReport] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false); // Added loading state
  const navigate = useNavigate();
  
  const [dates, setDates] = useState({
    from: new Date().toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_purchase_report&from=${dates.from}&to=${dates.to}`);
      setReport(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Report Fetch Error", err);
      setReport([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredReport = report.filter(item => 
    (item.supplier_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.bill_number || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredReport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchases");
    XLSX.writeFile(wb, `Purchase_Report_${dates.from}_to_${dates.to}.xlsx`);
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text("PURCHASE REPORT", 14, 15);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Report Period: ${dates.from} to ${dates.to}`, 14, 22);

      const tableColumn = ["Date", "Bill No", "Supplier", "Total Amount"];
      const tableRows = filteredReport.map(item => [
        item.transaction_date,
        item.bill_number,
        item.supplier_name.toUpperCase(),
        `INR ${parseFloat(item.total_amount || 0).toFixed(2)}`
      ]);

      // Use the internal doc.autoTable to ensure it works with the import
      doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 30,
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59] },
        styles: { fontSize: 9 },
      });

      doc.save(`Purchase_Report_${new Date().getTime()}.pdf`);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      alert("Could not generate PDF.");
    }
  };

  const deleteTransaction = async (id) => {
    if (window.confirm("Are you sure you want to delete this bill?")) {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=delete_transaction&id=${id}`);
        alert(res.data.message);
        fetchReport();
      } catch (err) { alert("Error deleting"); }
    }
  };

  useEffect(() => { fetchReport(); }, []);

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-md border-t-4 border-blue-600 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Purchase Report</h2>
        <div className="flex gap-2">
          <button onClick={exportToExcel} className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition">Excel 📗</button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-red-800 transition">PDF 📕</button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 bg-slate-50 p-4 rounded-lg border">
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase">From Date</label>
          <input type="date" className="border p-2 rounded text-sm"  style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.from} onChange={e => setDates({...dates, from: e.target.value})} />
        </div>
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase">To Date</label>
          <input type="date" className="border p-2 rounded text-sm"   style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.to} onChange={e => setDates({...dates, to: e.target.value})} />
        </div>
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase">Search Records</label>
          <input 
            type="text" 
            placeholder="Search Supplier or Bill No..." 
            className="border p-2 rounded text-sm" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button onClick={fetchReport} disabled={loading} className="mt-auto bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 transition h-[38px] disabled:bg-blue-300">
          {loading ? "Loading..." : "Fetch Data"}
        </button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white text-xs uppercase">
              <th className="p-4">Date</th>
              <th className="p-4">Bill No</th>
              <th className="p-4">Supplier</th>
              <th className="p-4 text-right">Total Amount</th>
              <th className="p-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
                <tr><td colSpan="5" className="p-10 text-center text-blue-600 font-bold">Fetching Data...</td></tr>
            ) : filteredReport.length > 0 ? (
              filteredReport.map((item) => (
                <tr key={item.id} className="border-b hover:bg-slate-50 transition text-sm">
                  <td className="p-4 font-medium">{item.transaction_date}</td>
                  <td className="p-4">{item.id}</td>
                  <td className="p-4 uppercase font-bold text-slate-600">{item.account_name}</td>
                  <td className="p-4 text-right font-bold text-green-700">₹{parseFloat(item.total_amount || 0).toFixed(2)}</td>
                  <td className="p-4 flex justify-center gap-2">
                    <button onClick={() => navigate(`/print-purchase/${item.id}`)} className="bg-slate-100 text-slate-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-slate-800 hover:text-white transition">Print</button>
                    <button onClick={() => navigate(`/purchase-entry/${item.id}`)} className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-blue-600 hover:text-white transition">Edit</button>
                    <button onClick={() => deleteTransaction(item.id)} className="bg-red-100 text-red-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-red-600 hover:text-white transition">Delete</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-10 text-center text-slate-400 italic">No records found.</td>
              </tr>
            )}
          </tbody>
          <tfoot className="bg-slate-50 font-bold">
            <tr>
              <td colSpan="3" className="p-4 text-right text-slate-500 uppercase text-xs">Page Total:</td>
              <td className="p-4 text-right text-blue-700 text-lg">
                ₹{filteredReport.reduce((acc, curr) => acc + parseFloat(curr.total_amount || 0), 0).toFixed(2)}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}