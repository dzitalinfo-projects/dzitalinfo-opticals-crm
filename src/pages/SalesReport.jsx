import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable'; // Import to register the plugin
import * as XLSX from 'xlsx';
import API_BASE_URL from '../config';

export default function SalesReport() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [dates, setDates] = useState({
    from: new Date().toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  const fetchSales = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_sales_report&from=${dates.from}&to=${dates.to}`);
      setSales(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching sales:", err);
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  // Safe filtering with null checks
  const filteredSales = sales.filter(sale => 
    (sale.account_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (sale.bill_number || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredSales);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, `Sales_Report_${dates.from}_to_${dates.to}.xlsx`);
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text("SALES REPORT", 14, 15);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Period: ${dates.from} to ${dates.to}`, 14, 22);

      const tableColumn = ["Date", "Customer Name", "Mobile/Bill No", "Total Amount"];
      const tableRows = filteredSales.map(sale => [
        sale.transaction_date,
        (sale.account_name || "N/A").toUpperCase(),
        sale.bill_number || "-",
        `INR ${parseFloat(sale.total_amount || 0).toFixed(2)}`
      ]);

      doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 30,
        theme: 'grid',
        headStyles: { fillColor: [22, 101, 52] }, // dark green
        styles: { fontSize: 9 }
      });

      doc.save(`Sales_Report_${dates.from}.pdf`);
    } catch (error) {
      console.error("PDF Export Error:", error);
      alert("Failed to generate PDF.");
    }
  };

  // ✅ NEW: SEND SMS LOGIC
  const sendSMS = async (sale) => {
    const customerMobile = sale.bill_number;
    const customerName = encodeURIComponent(sale.account_name || "Customer");
    const transactionId = sale.id;
    
    const smsUrl = `https://dzitalinfo.com/whatsapp-sms-api/send-sms?customer_mobile=${customerMobile}&customer_name=${customerName}&transaction_number=${transactionId}&msg_from=dzitalinfo-opticals-crm&to_sms=bill-invoice`;

    try {
      // We use a simple fetch or window.open if it's a redirect API, 
      // but usually for background triggering, axios/fetch is best.
      const res = await axios.get(smsUrl);
      alert("SMS Sent Successfully!");
    } catch (err) {
      console.error("SMS Error:", err);
      alert("SMS Triggered (Check API status)");
    }
  };

  const deleteSale = async (id) => {
    if (window.confirm("Are you sure you want to delete this invoice? This will also return items to stock.")) {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=delete_transaction&id=${id}`);
        alert(res.data.message);
        fetchSales();
      } catch (err) {
        alert("Delete failed");
      }
    }
  };

  useEffect(() => { fetchSales(); }, []);

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-md border-t-4 border-green-600 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Sales Report</h2>
        <div className="flex gap-2">
          <button onClick={exportToExcel} className="bg-green-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-green-800 transition">
            Excel 📗
          </button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-4 py-2 rounded text-xs font-bold hover:bg-red-800 transition">
            PDF 📕
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 bg-slate-50 p-4 rounded-lg border">
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</label>
          <input type="date" className="border p-2 rounded text-sm"  style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.from} onChange={e => setDates({...dates, from: e.target.value})} />
        </div>
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</label>
          <input type="date" className="border p-2 rounded text-sm"   style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }} value={dates.to} onChange={e => setDates({...dates, to: e.target.value})} />
        </div>
        <div className="flex flex-col text-left">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Search Customer / Bill</label>
          <input 
            type="text" 
            placeholder="Search name or mobile..." 
            className="border p-2 rounded text-sm" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={fetchSales} 
          disabled={loading}
          className="mt-auto bg-green-600 text-white px-8 py-2 rounded font-bold hover:bg-green-700 transition shadow-sm h-[38px] disabled:bg-green-300"
        >
          {loading ? "Loading..." : "Generate Report"}
        </button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white text-xs uppercase">
              <th className="p-4">Date</th>
              <th className="p-4">Customer Name</th>
              <th className="p-4">Mobile / Bill No</th>
              <th className="p-4 text-right">Total Amount</th>
              <th className="p-4 text-right text-green-600">Cash</th>
<th className="p-4 text-right text-blue-600">Online</th>
<th className="p-4">Mode</th>
<th className="p-4 text-right text-red-400">Balance ₹</th>
              <th className="p-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="p-10 text-center text-blue-600 font-bold">Loading Sales Data...</td></tr>
            ) : filteredSales.length > 0 ? (
              filteredSales.map(sale => (
                <tr key={sale.id} className="border-b hover:bg-slate-50 transition text-sm">
                  <td className="p-4 font-medium text-slate-600">{sale.transaction_date}</td>
                  <td className="p-4 font-bold text-slate-700 uppercase">{sale.account_name || "Guest"}</td>
                  <td className="p-4 text-slate-600">{sale.bill_number}</td>
                  <td className="p-4 text-right font-black text-green-700">
                    ₹{parseFloat(sale.total_amount || 0).toFixed(2)}
                  </td>
                  <td className="p-4 text-right font-bold text-green-600">
  ₹{parseFloat(sale.cash || 0).toFixed(2)}
</td>

<td className="p-4 text-right font-bold text-blue-600">
  ₹{parseFloat(sale.online_cash || 0).toFixed(2)}
</td>

<td className="p-4 text-xs text-slate-600">
  {sale.online_payment_mode || '-'}
</td>
<td className="p-4 text-right font-bold">
  {(() => {
    const bal = parseFloat(sale.total_amount || 0) - parseFloat(sale.cash || 0) - parseFloat(sale.online_cash || 0);
    return bal > 0
      ? <span className="text-red-600">₹{bal.toFixed(2)}</span>
      : <span className="text-green-500 text-[10px]">PAID ✓</span>;
  })()}
</td>
                  <td className="p-4 flex justify-center gap-2">
                    {/* ✅ Added SMS Button */}
                    <button onClick={() => sendSMS(sale)} className="bg-green-100 text-green-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-green-600 hover:text-white transition">SMS 💬</button>
                    <button onClick={() => navigate(`/print-invoice/${sale.id}`)} className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-blue-600 hover:text-white transition">Print</button>
                    <button onClick={() => navigate(`/order-panel/${sale.id}`)} className="bg-amber-100 text-amber-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-amber-600 hover:text-white transition">Edit</button>
                    <button onClick={() => deleteSale(sale.id)} className="bg-red-100 text-red-700 px-3 py-1 rounded text-[11px] font-bold hover:bg-red-600 hover:text-white transition">Delete</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="p-10 text-center text-slate-400 italic">No sales records found.</td>
              </tr>
            )}
          </tbody>
          <tfoot className="bg-slate-50 font-bold border-t-2">
            <tr>
              <td colSpan="3" className="p-4 text-right text-slate-500 uppercase text-xs">Total Sales (Visible):</td>
              <td className="p-4 text-right text-green-800 text-lg">
                ₹{filteredSales.reduce((acc, curr) => acc + parseFloat(curr.total_amount || 0), 0).toFixed(2)}
              </td>
               {/* TOTAL CASH */}
    <td className="p-4 text-right text-green-700 text-md">
      ₹{filteredSales
        .reduce((acc, curr) => acc + parseFloat(curr.cash || 0), 0)
        .toFixed(2)}
    </td>

    {/* TOTAL ONLINE */}
    <td className="p-4 text-right text-blue-700 text-md">
      ₹{filteredSales
        .reduce((acc, curr) => acc + parseFloat(curr.online_cash || 0), 0)
        .toFixed(2)}
    </td>

    {/* MODE EMPTY */}
    <td></td>
<td className="p-4 text-right text-red-700">
  ₹{filteredSales.reduce((acc, curr) =>
    acc + Math.max(0, parseFloat(curr.total_amount || 0) - parseFloat(curr.cash || 0) - parseFloat(curr.online_cash || 0)), 0
  ).toFixed(2)}
</td>
    {/* ACTION EMPTY */}
    <td></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}