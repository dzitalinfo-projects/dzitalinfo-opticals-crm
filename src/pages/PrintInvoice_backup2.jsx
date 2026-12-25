import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PrintInvoice() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);

  const isDirectLink = location.key === "default";

  useEffect(() => {
    if (id) {
      // Corrected URL structure to remove 'api' string and use standard query format
      axios.get(`${API_BASE_URL}api?action=get_invoice_data&id=${id}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Invoice Fetch Error:", err));
    }
  }, [id]);

  // ✅ UPDATED RAWBT PRINT FUNCTION (Base64 Text Method)
  const handleRawBT = () => {
    if (!data) return;

    const width = 48; // Standard character width for 80mm
    const line = "-".repeat(width) + "\n";
    const center = (t) => " ".repeat(Math.max(0, Math.floor((width - t.length) / 2))) + t + "\n";
    const row = (l, r) => l + " ".repeat(Math.max(1, width - l.length - r.length)) + r + "\n";

    let p = "";
    // Header Section
    p += center("DZITALINFO OPTICALS");
    p += center("Professional Eye Care Services");
    p += center("CASH MEMO");
    p += line;
    
    // Invoice Info
    p += `Bill No    : #${data.header.id}\n`;
    p += `Date       : ${data.header.transaction_date}\n`;
    p += `Customer   : ${data.header.supplier_name.toUpperCase()}\n`;
    p += `Mobile     : ${data.header.bill_number}\n`;
    p += line;

    // Items Table Header
    p += "Description              Qty           Total\n";
    p += line;

    // Items Logic
    data.items.forEach((item) => {
      const displayQty = Math.abs(item.quantity);
      const subtotal = (displayQty * parseFloat(item.sale_price)).toFixed(2);
      
      const name = item.product_code.substring(0, 24).padEnd(25);
      const qty = String(displayQty).padStart(5);
      const total = subtotal.padStart(15);
      
      p += `${name}${qty}${total}\n`;
      // Brand info on second line for clarity if needed
      p += `  (${item.brand} | ${item.product_type})\n`.substring(0, width) + "\n";
    });

    p += line;
    p += row("GRAND TOTAL:", "Rs." + parseFloat(data.header.total_amount).toFixed(2));
    p += line;

    // Footer
    p += center("THANK YOU FOR VISITING!");
    p += center("Goods once sold cannot be exchanged.");
    p += center("Software by Dzitalinfo");
    
    // Essential Cutting Space
    p += "\n\n\n\n\n";

    // Send to RawBT app via Base64 (The most stable method for your printer)
    window.location.href = "rawbt:base64," + btoa(unescape(encodeURIComponent(p)));
  };

  if (!data) return <div className="p-20 text-center font-mono">Generating Receipt #{id}...</div>;

  return (
    <div className="bg-gray-200 min-h-screen py-10 print:bg-white print:py-0 flex justify-center">
      <div className="w-full max-w-[400px] bg-white p-4 shadow-xl print:shadow-none print:max-w-full font-mono text-sm text-slate-900">
        
        {/* Actions - Hidden on Print */}
        <div className="flex justify-between mb-6 print:hidden border-b pb-4">
          {!isDirectLink ? (
            <button onClick={() => navigate(-1)} className="text-blue-600 font-bold">
              ← Back
            </button>
          ) : (
            <div /> 
          )}
          
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="bg-slate-700 text-white px-3 py-1 rounded text-xs font-bold">
              Print
            </button>
            <button onClick={handleRawBT} className="bg-indigo-600 text-white px-3 py-1 rounded text-xs font-bold shadow-md">
              RawBT ⚡
            </button>
          </div>
        </div>

        {/* --- Visual Layout for Browser --- */}
        <div id="thermal-receipt">
            <div className="text-center mb-4">
            <h1 className="text-xl font-black uppercase tracking-tighter">Dzitalinfo Opticals</h1>
            <p className="text-xs">Professional Eye Care Services</p>
            <div className="border-b border-dashed border-slate-400 my-2"></div>
            <h2 className="font-bold underline">CASH MEMO</h2>
            </div>

            <div className="mb-4 text-xs space-y-1">
            <div className="flex justify-between">
                <span>Bill No: #{data.header.id}</span>
                <span>Date: {data.header.transaction_date}</span>
            </div>
            <div className="flex justify-between">
                <span>Customer: <strong>{data.header.supplier_name}</strong></span>
            </div>
            <div>Mobile: {data.header.bill_number}</div>
            </div>

            <div className="border-b border-dashed border-slate-400 my-2"></div>

            <table className="w-full text-xs mb-4">
            <thead>
                <tr className="border-b border-slate-200">
                <th className="text-left py-1">Description</th>
                <th className="text-center py-1">Qty</th>
                <th className="text-right py-1">Total</th>
                </tr>
            </thead>
            <tbody>
                {data.items.map((item, idx) => {
                const displayQty = Math.abs(item.quantity);
                const subtotal = displayQty * parseFloat(item.sale_price);
                return (
                    <tr key={idx} className="align-top">
                    <td className="py-2">
                        <div className="font-bold uppercase">{item.product_code}</div>
                        <div className="text-[10px] text-slate-500">{item.brand} | {item.product_type}</div>
                    </td>
                    <td className="py-2 text-center">{displayQty}</td>
                    <td className="py-2 text-right">₹{subtotal.toFixed(2)}</td>
                    </tr>
                );
                })}
            </tbody>
            </table>

            <div className="flex justify-between font-bold text-base pt-2 border-t border-dashed border-slate-400">
            <span>GRAND TOTAL:</span>
            <span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
            </div>
        </div>

        <div className="border-b border-dashed border-slate-400 my-4"></div>

        <div className="text-center text-[10px] space-y-1">
          <p className="font-bold">THANK YOU FOR VISITING!</p>
          <p>Goods once sold cannot be taken back or exchanged.</p>
          <p className="pt-2 italic text-slate-400 uppercase">Software by Dzitalinfo</p>
        </div>

        <div className="h-12 print:block hidden"></div>
      </div>
    </div>
  );
}