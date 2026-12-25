import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PrintInvoice() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [printMode, setPrintMode] = useState('a4'); 

  const isDirectLink = location.key === "default";

  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_invoice_data&id=${id}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Invoice Fetch Error:", err));
    }
  }, [id]);

  const handleRawBT = () => {
    if (!data) return;
    const width = 48;
    const line = "-".repeat(width) + "\n";
    const center = (t) => " ".repeat(Math.max(0, Math.floor((width - t.length) / 2))) + t + "\n";
    let p = "";
    p += center("SPECS MART");
    p += center("CASH MEMO");
    p += line;
    p += `Bill No    : #${data.header.id}\n`;
    p += `Date       : ${data.header.transaction_date}\n`;
    p += `Customer   : ${(data.header.account_name || data.header.supplier_name).toUpperCase()}\n`;
    if(data.header.refer_name) p += `Ref By     : DR. ${data.header.refer_name.toUpperCase()}\n`;
    p += line;
    data.items.forEach((item) => {
      const subtotal = (Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(2);
      p += `${(item.product_code || "ITEM").substring(0, 24).padEnd(25)}${String(Math.abs(item.quantity)).padStart(5)}${subtotal.padStart(15)}\n`;
    });
    p += line;
    p += `GRAND TOTAL: Rs.${parseFloat(data.header.total_amount).toFixed(2).padStart(30)}\n`;
    window.location.href = "rawbt:base64," + btoa(unescape(encodeURIComponent(p)));
  };

  if (!data) return <div className="p-20 text-center font-mono italic">Loading Invoice Details...</div>;

  return (
    <div className="bg-gray-200 min-h-screen py-5 md:py-10 print:bg-white print:py-0 flex flex-col items-center">
      
      {/* --- ACTION BAR --- */}
      <div className="w-full max-w-[800px] flex justify-between mb-6 print:hidden bg-white p-4 shadow-md rounded border-b-2 border-indigo-500">
        <div className="flex gap-4 items-center">
          {!isDirectLink && <button onClick={() => navigate(-1)} className="text-blue-600 font-bold text-sm hover:underline">← Back</button>}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase text-slate-400">Mode:</span>
            <select 
                className="border p-1 text-sm font-bold rounded bg-slate-100 outline-none focus:ring-2 focus:ring-indigo-400"
                value={printMode}
                onChange={(e) => setPrintMode(e.target.value)}
            >
                <option value="a4">A4 (Standard)</option>
                <option value="thermal">Thermal (80mm)</option>
            </select>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="bg-slate-800 text-white px-5 py-1 rounded text-xs font-bold hover:bg-black transition">
            Print browser
          </button>
          {printMode === 'thermal' && (
            <button onClick={handleRawBT} className="bg-indigo-600 text-white px-5 py-1 rounded text-xs font-bold shadow-md animate-pulse">
              RawBT ⚡
            </button>
          )}
        </div>
      </div>

      {/* --- THERMAL VIEW --- */}
      {printMode === 'thermal' && (
        <div className="w-full max-w-[300px] bg-white p-4 shadow-xl print:shadow-none font-mono text-[12px] leading-tight text-black border border-dashed border-slate-300">
            <div className="text-center mb-2">
              <h1 className="text-lg font-black uppercase">SPECS MART</h1>
              <p className="text-[10px]">Professional Eye Care</p>
              <div className="border-b border-dashed border-black my-1"></div>
              <h2 className="font-bold">CASH MEMO</h2>
            </div>
            <div className="mb-2 text-[11px] space-y-0.5">
              <div className="flex justify-between"><span># {data.header.id}</span><span>{data.header.transaction_date}</span></div>
              <div className="uppercase">Cust: <b>{data.header.account_name || data.header.supplier_name}</b></div>
              {data.header.refer_name && <div className="font-bold">Ref: Dr. {data.header.refer_name.toUpperCase()}</div>}
            </div>
            <table className="w-full text-[11px]">
              <thead className="border-b border-black">
                <tr><th className="text-left">Item</th><th className="text-right">Qty</th><th className="text-right">Amt</th></tr>
              </thead>
              <tbody>
                {data.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-dotted border-slate-300">
                    <td className="py-1">{(item.product_code || "ITEM").substring(0,15)}</td>
                    <td className="py-1 text-right">{Math.abs(item.quantity)}</td>
                    <td className="py-1 text-right">{(Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-black mt-2">
              <span>NET TOTAL:</span><span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
            </div>
            <p className="text-center text-[10px] mt-4 uppercase">Thank You!</p>
        </div>
      )}

      {/* --- A4 VIEW --- */}
      {printMode === 'a4' && (
        <div className="w-[210mm] bg-white p-[15mm] md:p-[20mm] shadow-2xl print:shadow-none font-sans text-slate-900 border border-slate-200" id="a4-container">
          <div className="flex justify-between items-end border-b-2 border-slate-900 pb-2 mb-4">
            <div>
               <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">SPECS MART</h1>
               <p className="text-[10px] font-bold uppercase mt-1">Ambati Satram Junction, Phool Bag Road, VZM</p>
               <p className="text-[10px] font-medium">Contact: +91 {data.header.bill_number}</p>
            </div>
            <div className="text-right">
               <h2 className="text-xl font-black tracking-widest text-slate-300 leading-none mb-1">INVOICE</h2>
               <p className="text-[11px] font-bold">No: <span className="text-slate-700">#{data.header.id}</span></p>
               <p className="text-[11px] font-bold">Date: <span className="text-slate-700">{data.header.transaction_date}</span></p>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-4 items-start border-b border-slate-100 pb-3">
             <div>
                <h3 className="text-[8px] font-bold text-slate-400 uppercase mb-1">BILLED TO:</h3>
                <p className="text-xs font-black uppercase text-slate-800">{data.header.account_name || data.header.supplier_name}</p>
                <p className="text-[9px] font-medium">Mob: {data.header.bill_number}</p>
                {data.header.address && <p className="text-[8px] text-slate-500 italic">{data.header.address}</p>}
             </div>
             <div className="text-center px-2 border-x border-slate-100">
                <h3 className="text-[8px] font-bold text-slate-400 uppercase mb-1">REFER BY:</h3>
                <p className="text-[10px] text-red-700 font-bold uppercase italic">{data.header.refer_name ? `Dr. ${data.header.refer_name}` : 'Self'}</p>
             </div>
             <div className="text-right">
                <h3 className="text-[8px] font-bold text-slate-400 uppercase mb-1">TAX INFO:</h3>
                <p className="text-[10px] font-bold uppercase">{data.header.gst_number ? `GSTIN: ${data.header.gst_number}` : 'N/A'}</p>
             </div>
          </div>

          <table className="w-full border-collapse text-xs mb-3 border-b-2 border-slate-900">
             <thead>
                <tr className="bg-slate-800 text-white uppercase text-[9px] tracking-wider">
                   <th className="p-2 text-center w-10 border border-slate-800">S.N</th>
                   <th className="p-2 text-left border border-slate-800">Item Details</th>
                   <th className="p-2 text-center w-12 border border-slate-800">Qty</th>
                   <th className="p-2 text-right w-24 border border-slate-800">Rate</th>
                   <th className="p-2 text-right w-24 border border-slate-800">Total</th>
                </tr>
             </thead>
             <tbody>
                {data.items.map((item, idx) => (
                   <tr key={idx} className="border-b border-slate-100">
                      <td className="p-2 text-center border-x border-slate-50">{idx + 1}</td>
                      <td className="p-2 border-x border-slate-50">
                         <div className="font-bold uppercase text-slate-800 leading-none">{item.name || item.product_code}</div>
                         <div className="text-[9px] text-slate-400 mt-1">[{item.product_code}] | {item.brand}</div>
                      </td>
                      <td className="p-2 text-center border-x border-slate-50">{Math.abs(item.quantity)}</td>
                      <td className="p-2 text-right border-x border-slate-50">{parseFloat(item.sale_price).toFixed(2)}</td>
                      <td className="p-2 text-right font-bold border-x border-slate-50">{(Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(2)}</td>
                   </tr>
                ))}
             </tbody>
             <tfoot>
                <tr className="bg-slate-50">
                   <td colSpan="4" className="p-2 text-right font-black uppercase text-[10px]">Grand Total</td>
                   <td className="p-2 text-right font-black text-sm text-slate-900 bg-slate-100">₹{parseFloat(data.header.total_amount).toFixed(2)}</td>
                </tr>
             </tfoot>
          </table>

          <div className="flex justify-between items-end mt-8">
             <div className="text-[9px] space-y-0.5 text-slate-400 w-3/5 italic">
                <p className="font-bold text-slate-700 uppercase text-[8px] not-italic mb-1">Terms & Conditions:</p>
                <p>• Goods once sold cannot be returned.</p>
                <p>• 100% Payment required at delivery.</p>
             </div>
             <div className="text-center w-2/5 flex flex-col items-center">
                <div className="h-10 w-44 border-b border-slate-400 mb-1"></div>
                <p className="text-[8px] font-black uppercase text-slate-300">Authorized Signatory</p>
                <p className="text-[9px] font-bold text-slate-800">For SPECS MART</p>
             </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { background: white !important; margin: 0; padding: 0; }
          /* Fix for extra borders/blank space */
          html, body { height: auto !important; overflow: visible !important; }
          @page { margin: 0; size: auto; }
          #a4-container {
            border: none !important;
            box-shadow: none !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10mm !important;
          }
        }
      `}</style>
    </div>
  );
}