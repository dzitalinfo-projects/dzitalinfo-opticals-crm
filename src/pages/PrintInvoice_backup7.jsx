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
const [company, setCompany] = useState(null);
  const isDirectLink = location.key === "default";
const itemPrescription = data?.items?.[0] || {};
 useEffect(() => {
  if (id) {
    axios.get(`${API_BASE_URL}api?action=get_invoice_data&id=${id}`)
      .then(res => setData(res.data))
      .catch(err => console.error("Invoice Fetch Error:", err));
  }
  axios.get(`${API_BASE_URL}api?action=get_company`)
    .then(res => { if (res.data && res.data.id) setCompany(res.data); })
    .catch(err => console.error("Company Fetch Error:", err));
}, [id]);

  const handleRawBT = () => {
    if (!data) return;
    const width = 48;
    const line = "-".repeat(width) + "\n";
    const center = (t) => " ".repeat(Math.max(0, Math.floor((width - t.length) / 2))) + t + "\n";
    let p = "";
    p += center((company?.company_name || 'YOUR SHOP').toUpperCase());
    p += center("CASH MEMO");
    p += line;
    p += `Bill No    : #${data.header.id}\n`;
    p += `Date       : ${data.header.transaction_date}\n`;
    p += `Customer   : ${(data.header.account_name || data.header.supplier_name).toUpperCase()}\n`;
    if(data.header.refer_name) p += `Ref By     : DR. ${data.header.refer_name.toUpperCase()}\n`;
    p += line;

    // Items List First for Thermal
    data.items.forEach((item) => {
      const subtotal = (Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(2);
      p += `${(item.product_code || "ITEM").substring(0, 24).padEnd(25)}${String(Math.abs(item.quantity)).padStart(5)}${subtotal.padStart(15)}\n`;
    });
    
    p += line;
    // Prescription Matrix after Items for Thermal
    p += center("PRESCRIPTION");
    p += `RE (DV): ${data.header.dv_re_sph || '0'} / ${data.header.dv_re_cyl || '0'} x ${data.header.dv_re_axis || '0'}\n`;
    p += `LE (DV): ${data.header.dv_le_sph || '0'} / ${data.header.dv_le_cyl || '0'} x ${data.header.dv_le_axis || '0'}\n`;
    if(data.header.add_re_sph) p += `ADD: RE: ${data.header.add_re_sph} | LE: ${data.header.add_le_sph}\n`;
    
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

      {/* --- THERMAL VIEW (Reordered: Items first, then Prescription) --- */}
      {printMode === 'thermal' && (
        <div className="w-full max-w-[300px] bg-white p-4 shadow-xl print:shadow-none font-mono text-[11px] leading-tight text-black border border-dashed border-slate-300">
            <div className="text-center mb-2">
              <h1 className="text-lg font-black uppercase">SPECS MART</h1>
              <div className="border-b border-dashed border-black my-1"></div>
              <h2 className="font-bold underline">CASH MEMO</h2>
            </div>
            <div className="mb-2 space-y-0.5">
              <div className="flex justify-between"><span># {data.header.id}</span><span>{data.header.transaction_date}</span></div>
              <div className="text-[10px] mt-1 text-right w-full">
  Delivery: {data.header.delivery_date || '-'}
</div>
              <div className="uppercase font-bold">Cust: {data.header.account_name || data.header.supplier_name}</div>
            </div>

            {/* 1. Thermal Store Details First */}
            <table className="w-full mt-2">
              <thead className="border-b border-black">
                <tr><th className="text-left py-1">Item</th><th className="text-center py-1">Qty</th>
                  <th className="text-right py-1">Rate</th>
                  <th className="text-right py-1">Disc</th>
                  <th className="text-right py-1">Total</th></tr>
              </thead>
              <tbody>
                {data.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-dotted border-slate-300">
                    <td className="py-1">{(item.product_code || "ITEM").substring(0,15)}</td>
                  <td className="py-1 text-center">{Math.abs(item.quantity)}</td>
                    <td className="py-1 text-right">{parseFloat(item.rate || item.sale_price).toFixed(0)}</td>
                    <td className="py-1 text-right">{parseFloat(item.disc_amt || 0).toFixed(0)}</td>
                    <td className="py-1 text-right">{(Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(0)}</td> </tr>
                ))}
              </tbody>
            </table>

            {/* 2. Thermal Prescription Below Items */}
           {data.items  .filter(item => item.product_type === 'Lens').map((item, idx) => (
  <div key={idx} className="border-y border-black py-1 my-2 bg-slate-50">

    <div className="text-center font-black text-[9px] mb-1 uppercase underline">
      Prescription {idx + 1}
    </div>

    <div className="flex justify-between font-bold text-[10px]">
      <span>EYE</span><span>SPH</span><span>CYL</span><span>AXIS</span>
    </div>

    {/* RIGHT */}
    <div className="flex justify-between text-[10px]">
      <span>R(DV)</span>
      <span>{item.dv_re_sph || '-'}</span>
      <span>{item.dv_re_cyl || '-'}</span>
      <span>{item.dv_re_axis || '-'}</span>
    </div>

    {/* LEFT */}
    <div className="flex justify-between text-[10px]">
      <span>L(DV)</span>
      <span>{item.dv_le_sph || '-'}</span>
      <span>{item.dv_le_cyl || '-'}</span>
      <span>{item.dv_le_axis || '-'}</span>
    </div>

    {/* ADD */}
    {(item.add_re_sph || item.add_le_sph) && (
      <div className="mt-1 border-t border-dotted pt-1 text-[9px]">
        ADD: RE:{item.add_re_sph || '-'} | LE:{item.add_le_sph || '-'}
      </div>
    )}

  </div>
))}
            <div className="flex justify-between font-bold text-sm pt-1 border-t border-black mt-2">
              <span>TOTAL:</span><span>₹{parseFloat(data.header.total_amount).toFixed(2)}</span>
            </div>
            <div className="text-[10px] mt-1 text-right w-full">
  Cash : ₹{parseFloat(data.header.cash || 0).toFixed(2)}
</div>

<div className="text-[10px] text-right w-full">
  Online : ₹{parseFloat(data.header.online_cash || 0).toFixed(2)}
</div>

<div className="text-[10px] text-right w-full">
  Mode : {data.header.online_payment_mode || '-'}
</div>
            <p className="text-center text-[10px] mt-4 uppercase">Thank You!</p>
        </div>
      )}

      {/* --- A4 VIEW (Reordered: Store Details first, then Prescription) --- */}
      {printMode === 'a4' && (
        <div className="w-[210mm] bg-white p-[15mm] md:p-[20mm] shadow-2xl print:shadow-none font-sans text-slate-900 border border-slate-200" id="a4-container">
          
          <div className="flex justify-between items-end border-b-2 border-slate-900 pb-2 mb-4">
            {/* <div>
               <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">SPECS MART</h1>
               <p className="text-[10px] font-bold uppercase mt-1">Ambati Satram Junction, Phool Bag Road, VZM</p>
               <p className="text-[10px] font-medium">Contact: +91 {data.header.bill_number}</p>
            </div> */}
           
<div className="flex items-center gap-3">
  {company?.photo && (
    <img src={company.photo} alt="logo" className="w-14 h-14 object-contain rounded" />
  )}
  <div>
    <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none uppercase">
      {company?.company_name || 'YOUR SHOP'}
    </h1>
    {company?.proprietor_name && (
      <p className="text-[10px] font-bold uppercase mt-0.5"> {company.proprietor_name}</p>
    )}
    <p className="text-[10px] font-bold uppercase mt-0.5">{company?.address || ''}</p>
    <p className="text-[10px] font-medium">
      Contact: {company?.mobile || ''} {company?.email ? `| ${company.email}` : ''}
    </p>
    {company?.gstin && (
      <p className="text-[9px] font-bold text-indigo-600">GSTIN: {company.gstin}</p>
    )}
  </div>
</div>
            <div className="text-right">
               <h2 className="text-xl font-black tracking-widest text-slate-300 leading-none mb-1">INVOICE</h2>
               <p className="text-[11px] font-bold">Inv: <span className="text-slate-700">#{data.header.invoice_number}</span></p>
               <p className="text-[11px] font-bold">Date: <span className="text-slate-700">{data.header.transaction_date}</span></p>
               <p className="text-[11px] font-bold">
  Delivery: <span className="text-slate-700">
    {data.header.delivery_date || '-'}
  </span>
</p>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-4 items-start border-b border-slate-100 pb-3">
             <div>
                <h3 className="text-[8px] font-bold text-slate-400 uppercase mb-1">BILLED TO:</h3>
                <p className="text-xs font-black uppercase text-slate-800">{data.header.account_name || data.header.supplier_name}</p>
                <p className="text-[9px] font-medium">Mob: {data.header.bill_number}</p>
                {data.header.address && <p className="text-[8px] text-slate-500 italic leading-tight">{data.header.address}</p>}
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

          {/* 1. A4 STORE DETAILS (TABLE) FIRST */}
          <table className="w-full border-collapse text-xs mb-6 border-b-2 border-slate-900">
             <thead>
                <tr className="bg-slate-800 text-white uppercase text-[9px] tracking-wider">
                   <th className="p-2 text-center w-10 border border-slate-800">S.N</th>
                   <th className="p-2 text-left border border-slate-800">Item Description</th>
                  <th className="p-2 text-center w-12">Qty</th>
                   <th className="p-2 text-right w-20">Rate</th>
                   <th className="p-2 text-right w-20">Disc Amt</th>
                   <th className="p-2 text-right w-20">Sale Price</th>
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
                      <td className="p-2 text-center font-bold">{Math.abs(item.quantity)}</td>
                      <td className="p-2 text-right">₹{parseFloat(item.rate || item.sale_price).toFixed(2)}</td>
                      <td className="p-2 text-right text-orange-600">₹{parseFloat(item.disc_amt || 0).toFixed(2)}</td>
                      <td className="p-2 text-right font-medium">₹{parseFloat(item.sale_price).toFixed(2)}</td>
                      <td className="p-2 text-right font-bold border-x border-slate-50">{(Math.abs(item.quantity) * parseFloat(item.sale_price)).toFixed(2)}</td>
                   </tr>
                ))}
             </tbody>
             <tfoot>
                <tr className="bg-slate-50 font-black">
                   <td colSpan="6" className="p-2 text-right uppercase text-[10px]">Grand Total (Payable)</td>
                   <td className="p-2 text-right text-sm text-slate-900 bg-slate-100 border border-slate-300">₹{parseFloat(data.header.total_amount).toFixed(2)}</td>
                </tr>
             </tfoot>
          </table>
<div className="mt-3 flex justify-end">
  <div className="text-xs space-y-1 text-right">

    <div>
      <span className="font-bold">Cash:</span> ₹{parseFloat(data.header.cash || 0).toFixed(2)}
    </div>

    <div>
      <span className="font-bold">Online:</span> ₹{parseFloat(data.header.online_cash || 0).toFixed(2)}
    </div>

    <div>
      <span className="font-bold">Mode:</span> {data.header.online_payment_mode || '-'}
    </div>

  </div>
</div>
          {/* 2. A4 PRESCRIPTION MATRIX BELOW ITEMS */}
          {/* <div className="mb-4 border border-slate-300 rounded overflow-hidden shadow-sm">
             <div className="bg-slate-100 p-1 text-center font-black uppercase text-[9px] border-b border-slate-300 tracking-tighter">Eye Prescription Details</div>
             <table className="w-full text-[10px] text-center border-collapse">
                <thead className="bg-slate-50 font-bold uppercase text-[8px]">
                    <tr>
                        <th className="border-r border-b p-1 w-10">Type</th>
                        <th colSpan="5" className="border-r border-b bg-blue-50/50 text-blue-800">Right Eye (OD)</th>
                        <th colSpan="5" className="border-b bg-green-50/50 text-green-800">Left Eye (OS)</th>
                    </tr>
                    <tr className="text-[7px] text-slate-500">
                        <th className="border-r p-1"></th>
                        <th className="border-r p-1">SPH</th><th className="border-r p-1">CYL</th><th className="border-r p-1">AXIS</th><th className="border-r p-1">PD</th><th className="border-r p-1">VA</th>
                        <th className="border-r p-1">SPH</th><th className="border-r p-1">CYL</th><th className="border-r p-1">AXIS</th><th className="border-r p-1">PD</th><th>VA</th>
                    </tr>
                </thead>
                <tbody className="font-bold text-slate-700">
                    <tr className="border-t border-slate-200">
                        <td className="bg-slate-50 border-r p-1 text-[8px] font-black">DV</td>
                        <td className="border-r p-1">{itemPrescription.dv_re_sph||'-'}</td><td className="border-r p-1">{itemPrescription.dv_re_cyl||'-'}</td><td className="border-r p-1">{itemPrescription.dv_re_axis||'-'}</td><td className="border-r p-1">{itemPrescription.dv_re_pd||'-'}</td><td className="border-r p-1">{itemPrescription.dv_re_va||'-'}</td>
                        <td className="border-r p-1">{itemPrescription.dv_le_sph||'-'}</td><td className="border-r p-1">{itemPrescription.dv_le_cyl||'-'}</td><td className="border-r p-1">{itemPrescription.dv_le_axis||'-'}</td><td className="border-r p-1">{itemPrescription.dv_le_pd||'-'}</td><td className="p-1">{itemPrescription.dv_le_va||'-'}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                        <td className="bg-slate-50 border-r p-1 text-[8px] font-black">NV</td>
                        <td className="border-r p-1">{itemPrescription.nv_re_sph||'-'}</td><td className="border-r p-1">{itemPrescription.nv_re_cyl||'-'}</td><td className="border-r p-1">{itemPrescription.nv_re_axis||'-'}</td><td className="border-r p-1">{itemPrescription.nv_re_pd||'-'}</td><td className="border-r p-1">{itemPrescription.nv_re_va||'-'}</td>
                        <td className="border-r p-1">{itemPrescription.nv_le_sph||'-'}</td><td className="border-r p-1">{itemPrescription.nv_le_cyl||'-'}</td><td className="border-r p-1">{itemPrescription.nv_le_axis||'-'}</td><td className="border-r p-1">{itemPrescription.nv_le_pd||'-'}</td><td className="p-1">{itemPrescription.nv_le_va||'-'}</td>
                    </tr>
                    <tr className="border-t border-slate-200 bg-yellow-50/10">
                        <td className="bg-slate-50 border-r p-1 text-[8px] font-black">ADD</td>
                        <td colSpan="5" className="border-r p-1">{itemPrescription.add_re_sph||'-'}</td>
                        <td colSpan="5" className="p-1">{itemPrescription.add_le_sph||'-'}</td>
                    </tr>
                </tbody>
             </table>
             {data.header.lens_type_note && (
               <div className="p-1.5 text-[9px] bg-white italic border-t border-slate-200">
                 <span className="font-black text-slate-400 uppercase mr-1">Instructions:</span> {itemPrescription.lens_type_note}
               </div>
             )}
          </div> */}
{data.items.filter(item => item.product_type === 'Lens').map((item, idx) => (
  <div key={idx} className="mb-4 border border-slate-300 rounded overflow-hidden shadow-sm">
    
    {/* Title */}
    <div className="bg-slate-100 p-1 text-center font-black uppercase text-[9px] border-b border-slate-300 tracking-tighter">
      Eye Prescription Details {idx + 1} ({item.name})
    </div>

    {/* Table */}
    <table className="w-full text-[10px] text-center border-collapse">
      
      <thead className="bg-slate-50 font-bold uppercase text-[8px]">
        <tr>
          <th className="border-r border-b p-1 w-10">Type</th>
          <th colSpan="5" className="border-r border-b bg-blue-50/50 text-blue-800">Right Eye (OD)</th>
          <th colSpan="5" className="border-b bg-green-50/50 text-green-800">Left Eye (OS)</th>
        </tr>
        <tr className="text-[7px] text-slate-500">
          <th className="border-r p-1"></th>
          <th className="border-r p-1">SPH</th>
          <th className="border-r p-1">CYL</th>
          <th className="border-r p-1">AXIS</th>
          <th className="border-r p-1">PD</th>
          <th className="border-r p-1">VA</th>

          <th className="border-r p-1">SPH</th>
          <th className="border-r p-1">CYL</th>
          <th className="border-r p-1">AXIS</th>
          <th className="border-r p-1">PD</th>
          <th>VA</th>
        </tr>
      </thead>

      <tbody className="font-bold text-slate-700">
        
        {/* DV */}
        <tr className="border-t border-slate-200">
          <td className="bg-slate-50 border-r p-1 text-[8px] font-black">DV</td>

          <td className="border-r p-1">{item.dv_re_sph || '-'}</td>
          <td className="border-r p-1">{item.dv_re_cyl || '-'}</td>
          <td className="border-r p-1">{item.dv_re_axis || '-'}</td>
          <td className="border-r p-1">{item.dv_re_pd || '-'}</td>
          <td className="border-r p-1">{item.dv_re_va || '-'}</td>

          <td className="border-r p-1">{item.dv_le_sph || '-'}</td>
          <td className="border-r p-1">{item.dv_le_cyl || '-'}</td>
          <td className="border-r p-1">{item.dv_le_axis || '-'}</td>
          <td className="border-r p-1">{item.dv_le_pd || '-'}</td>
          <td className="p-1">{item.dv_le_va || '-'}</td>
        </tr>

        {/* NV */}
        <tr className="border-t border-slate-200">
          <td className="bg-slate-50 border-r p-1 text-[8px] font-black">NV</td>

          <td className="border-r p-1">{item.nv_re_sph || '-'}</td>
          <td className="border-r p-1">{item.nv_re_cyl || '-'}</td>
          <td className="border-r p-1">{item.nv_re_axis || '-'}</td>
          <td className="border-r p-1">{item.nv_re_pd || '-'}</td>
          <td className="border-r p-1">{item.nv_re_va || '-'}</td>

          <td className="border-r p-1">{item.nv_le_sph || '-'}</td>
          <td className="border-r p-1">{item.nv_le_cyl || '-'}</td>
          <td className="border-r p-1">{item.nv_le_axis || '-'}</td>
          <td className="border-r p-1">{item.nv_le_pd || '-'}</td>
          <td className="p-1">{item.nv_le_va || '-'}</td>
        </tr>

        {/* ADD */}
        <tr className="border-t border-slate-200 bg-yellow-50/10">
          <td className="bg-slate-50 border-r p-1 text-[8px] font-black">ADD</td>

          {/* <td colSpan="1" className="border-r p-1">
            {item.add_re_sph || '-'}
          </td>
          <td colSpan="5" className="p-1">
            {item.add_le_sph || '-'}
          </td> */}
          <td className="border-r p-1">{item.add_re_sph || '-'}</td>
          <td className="border-r p-1">{item.add_r_cyl || '-'}</td>
          <td className="border-r p-1">{item.add_r_axis || '-'}</td>
          <td className="border-r p-1">{item.add_r_pd || '-'}</td>
          <td className="border-r p-1">{item.add_r_va || '-'}</td>

          <td className="border-r p-1">{item.add_l_sph || '-'}</td>
          <td className="border-r p-1">{item.add_l_cyl || '-'}</td>
          <td className="border-r p-1">{item.add_l_axis || '-'}</td>
          <td className="border-r p-1">{item.add_l_pd || '-'}</td>
          <td className="p-1">{item.add_l_va || '-'}</td>
        </tr>

      </tbody>
    </table>
  </div>
))}
          {/* Footer Area */}
          <div className="flex justify-between items-end mt-12">
             <div className="text-[9px] space-y-0.5 text-slate-400 w-3/5 italic border-l-2 border-slate-100 pl-3">
                <p className="font-bold text-slate-700 uppercase text-[8px] not-italic mb-1">Terms & Conditions:</p>
                <p>• Goods once sold cannot be returned.</p>
                <p>• Warranty subject to manufacturer terms.</p>
                <p>• 100% Payment required at delivery.</p>
             </div>
             <div className="text-center w-2/5 flex flex-col items-center">
                <div className="h-10 w-44 border-b border-slate-400 mb-1"></div>
                <p className="text-[8px] font-black uppercase text-slate-300">Authorized Signatory</p>
<p className="text-[9px] font-bold text-slate-800">For {company?.company_name || 'YOUR SHOP'}</p>
             </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { background: white !important; margin: 0; padding: 0; }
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