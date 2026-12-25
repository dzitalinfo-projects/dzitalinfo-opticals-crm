import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PrintPurchase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [company, setCompany] = useState(null);
  const showGst = company ? Number(company.gst_enabled) !== 0 : false;

  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_purchase_invoice_data&id=${id}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Purchase Fetch Error:", err));

      const clientCode = localStorage.getItem("optical_client_code") || "";
      axios.get(`${API_BASE_URL}api.php?action=get_company&client_code=${encodeURIComponent(clientCode)}`)
        .then(res => { if (res.data && res.data.id) setCompany(res.data); })
        .catch(err => console.error("Company Fetch Error:", err));
    }
  }, [id]);

  // ✅ IMPROVED RAWBT PRINT FUNCTION (Base64 Text Method)
  const handleRawBT = () => {
    if (!data) return;

    const width = 48; // Standard character width for 80mm
    const line = "-".repeat(width) + "\n";
    const center = (t) => " ".repeat(Math.max(0, Math.floor((width - t.length) / 2))) + t + "\n";
    const row = (l, r) => l + " ".repeat(Math.max(1, width - l.length - r.length)) + r + "\n";

    let p = "";
    // Header
    p += center("DZITALINFO OPTICALS");
    p += center("PURCHASE VOUCHER");
    p += line;
    
    // Details
    p += `Voucher ID : #${data.header.id}\n`;
    p += `Date       : ${data.header.transaction_date}\n`;
    p += `Supplier   : ${(data.header.account_name || '').toUpperCase()}\n`;
    p += `Bill Ref   : ${data.header.purchase_bill_number || ''}\n`;
    p += line;

    // Table Header
    p += "Item Details             Qty           Total\n";
    p += line;

    // Items
    data.items.forEach((item) => {
      const name = item.product_code.substring(0, 24).padEnd(25);
      const qty = String(item.quantity).padStart(5);
      const total = (item.quantity * item.purchase_price).toFixed(2).padStart(15);
      p += `${name}${qty}${total}\n`;
    });

    p += line;
if (showGst && Number(data.header.total_taxable_value) > 0) {
  p += row("Taxable Value:", "Rs." + parseFloat(data.header.total_taxable_value).toFixed(2));
  p += row("GST / Tax:", "Rs." + parseFloat(data.header.total_tax_value || 0).toFixed(2));
}
    p += row("NET TOTAL:", "Rs." + parseFloat(data.header.total_amount).toFixed(2));
    p += line;
    
    // Footer
    p += center("Verified Internal Document");
    p += center("Software by Dzitalinfo");
    
    // Cutting Space
    p += "\n\n\n\n\n";

    // Direct Base64 Intent for RawBT (Most stable method)
    window.location.href = "rawbt:base64," + btoa(unescape(encodeURIComponent(p)));
  };

  if (!data) return <div className="p-20 text-center font-mono">Loading Purchase Bill #{id}...</div>;

  return (
    <div className="bg-slate-100 min-h-screen py-10 print:bg-white print:py-0 flex justify-center">
      <div className="w-full max-w-[800px] bg-white p-8 shadow-xl print:shadow-none font-sans text-slate-800">
        
        {/* Actions - Hidden on Print */}
        <div className="flex justify-between mb-8 print:hidden border-b pb-4">
          <button onClick={() => navigate(-1)} className="text-blue-600 font-bold">← Back</button>
          <div className="flex gap-2">
            <button 
              onClick={() => window.print()} 
              className="bg-blue-600 text-white px-6 py-2 rounded shadow font-bold"
            >
              Browser Print
            </button>
            <button 
              onClick={handleRawBT} 
              className="bg-indigo-700 text-white px-6 py-2 rounded shadow font-bold"
            >
              RawBT Print ⚡
            </button>
          </div>
        </div>

        {/* --- Visual View for Desktop/Browser --- */}
        <div id="thermal-receipt">
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
            <div>
              <h1 className="text-2xl font-black uppercase text-slate-900">Dzitalinfo Opticals</h1>
              <p className="text-sm">Inward Purchase Record</p>
            </div>
            <div className="text-right text-sm">
              <h2 className="text-xl font-bold text-blue-700">PURCHASE VOUCHER</h2>
              <p>System ID: <strong>#{data.header.purchase_bill_number}</strong></p>
              <p>Date: <strong>{data.header.transaction_date}</strong></p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
            <div className="bg-slate-50 p-4 rounded border">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Supplier Details</h3>
              <p className="text-lg font-bold uppercase">{data.header.account_name}</p>
              <p>Bill/Ref No: <strong>{data.header.purchase_bill_number}</strong></p>
            </div>
            <div className="bg-slate-50 p-4 rounded border text-right">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Internal Note</h3>
                {showGst && (
                  <p>GST: {Number(data.header.total_taxable_value) > 0 ? 'Applied' : 'Not Applicable'}</p>
                )}
              <p>Status: Received & Stocked</p>
            </div>
          </div>

          <table className="w-full text-sm mb-8">
            <thead>
              <tr className="bg-slate-800 text-white text-left">
                <th className="p-3">Product Description</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Rate</th>
                <th className="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, idx) => (
                <tr key={idx} className="border-b">
                  <td className="p-3">
                    <div className="font-bold">{item.product_code}</div>
                    <div className="text-xs text-slate-500">{item.brand}</div>
                  </td>
                  <td className="p-3">{item.product_type}</td>
                  <td className="p-3 text-center font-bold">{item.quantity}</td>
                  <td className="p-3 text-right">₹{parseFloat(item.purchase_price).toFixed(2)}</td>
                  <td className="p-3 text-right font-bold">₹{(item.quantity * item.purchase_price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
          <div className="w-72 bg-slate-900 text-white p-4 rounded-lg space-y-1">
               {showGst && Number(data.header.total_taxable_value) > 0 && (
              <>
                <div className="flex justify-between text-sm">
                  <span>Taxable Value:</span>
                  <span>₹{parseFloat(data.header.total_taxable_value).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-orange-300">
                  <span>GST / Tax:</span>
                  <span>₹{parseFloat(data.header.total_tax_value || 0).toFixed(2)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between text-lg font-black border-t border-slate-600 pt-1">
              <span>NET TOTAL:</span>
              <span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
            </div>
          </div>
        </div>
        </div>

        <div className="mt-12 pt-8 border-t border-dashed text-center text-xs text-slate-400">
          <p>Verified Internal Document - Dzitalinfo Optical CRM</p>
        </div>
      </div>
    </div>
  );
}