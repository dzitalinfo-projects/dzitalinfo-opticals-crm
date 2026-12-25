import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config'; // Import the dynamic URL

export default function PrintPurchase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_purchase_invoice_data&id=${id}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Purchase Fetch Error:", err));
    }
  }, [id]);

  if (!data) return <div className="p-20 text-center font-mono">Loading Purchase Bill #{id}...</div>;

  return (
    <div className="bg-slate-100 min-h-screen py-10 print:bg-white print:py-0 flex justify-center">
      <div className="w-full max-w-[800px] bg-white p-8 shadow-xl print:shadow-none font-sans text-slate-800">
        
        {/* Actions */}
        <div className="flex justify-between mb-8 print:hidden border-b pb-4">
          <button onClick={() => navigate(-1)} className="text-blue-600 font-bold">← Back</button>
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-6 py-2 rounded shadow">Print Office Copy</button>
        </div>

        {/* Header */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
          <div>
            <h1 className="text-2xl font-black uppercase text-slate-900">Dzitalinfo Opticals</h1>
            <p className="text-sm">Inward Purchase Record</p>
          </div>
          <div className="text-right text-sm">
            <h2 className="text-xl font-bold text-blue-700">PURCHASE VOUCHER</h2>
            <p>System ID: <strong>#{data.header.id}</strong></p>
            <p>Date: <strong>{data.header.transaction_date}</strong></p>
          </div>
        </div>

        {/* Details Section */}
        <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
          <div className="bg-slate-50 p-4 rounded border">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Supplier Details</h3>
            <p className="text-lg font-bold uppercase">{data.header.supplier_name}</p>
            <p>Bill/Ref No: <strong>{data.header.bill_number}</strong></p>
          </div>
          <div className="bg-slate-50 p-4 rounded border text-right">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Internal Note</h3>
            <p>Tax Rule: {data.header.tax_rule}</p>
            <p>Status: Received & Stocked</p>
          </div>
        </div>

        {/* Items Table */}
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

        {/* Summary */}
        <div className="flex justify-end">
          <div className="w-64 bg-slate-900 text-white p-4 rounded-lg">
            <div className="flex justify-between text-lg font-black">
              <span>NET TOTAL:</span>
              <span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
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