import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PrintInvoice() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);

  // Logic: If the history key is 'default', it means the user landed here directly
  const isDirectLink = location.key === "default";

  useEffect(() => {
    if (id) {
      // Fixed the URL structure to include the dot if API_BASE_URL ends at the folder level
      axios.get(`${API_BASE_URL}api?action=get_invoice_data&id=${id}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Invoice Fetch Error:", err));
    }
  }, [id]);

  if (!data) return <div className="p-20 text-center font-mono">Generating Receipt #{id}...</div>;

  return (
    <div className="bg-gray-200 min-h-screen py-10 print:bg-white print:py-0 flex justify-center">
      <div className="w-full max-w-[400px] bg-white p-4 shadow-xl print:shadow-none print:max-w-full font-mono text-sm text-slate-900">
        
        {/* Actions - Hidden on Print */}
        <div className="flex justify-between mb-6 print:hidden border-b pb-4">
          {/* Only show Back button if NOT a direct link */}
          {!isDirectLink ? (
            <button onClick={() => navigate(-1)} className="text-blue-600 font-bold">
              ← Back
            </button>
          ) : (
            <div /> // Empty div to maintain flex spacing
          )}
          
          <button onClick={() => window.print()} className="bg-slate-800 text-white px-4 py-1 rounded">
            Print Receipt
          </button>
        </div>

        {/* Header Section */}
        <div className="text-center mb-4">
          <h1 className="text-xl font-black uppercase tracking-tighter">Dzitalinfo Opticals</h1>
          <p className="text-xs">Professional Eye Care Services</p>
          <div className="border-b border-dashed border-slate-400 my-2"></div>
          <h2 className="font-bold underline">CASH MEMO</h2>
        </div>

        {/* Invoice Info */}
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

        {/* Items Table */}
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
                    <div className="font-bold">{item.product_code}</div>
                    <div className="text-[10px] text-slate-500">{item.brand} | {item.product_type}</div>
                  </td>
                  <td className="py-2 text-center">{displayQty}</td>
                  <td className="py-2 text-right">₹{subtotal.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex justify-between font-bold text-base pt-2">
          <span>GRAND TOTAL:</span>
          <span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
        </div>

        <div className="border-b border-dashed border-slate-400 my-4"></div>

        <div className="text-center text-[10px] space-y-1">
          <p className="font-bold">THANK YOU FOR VISITING!</p>
          <p>Goods once sold cannot be taken back or exchanged.</p>
        </div>

        <div className="h-12 print:block hidden"></div>
      </div>
    </div>
  );
}