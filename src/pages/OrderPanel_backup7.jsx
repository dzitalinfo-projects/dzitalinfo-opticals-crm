import React, { useState, useEffect, memo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

// Optimization: Sub-component for individual matrix cells to prevent total page lag
const MatrixInput = memo(({ val, field, onUpdate }) => {
  return (
    <input 
      className="w-full h-full p-1 text-center font-bold outline-none focus:bg-yellow-50 text-xs border-r border-b border-slate-300" 
      value={val || ''} 
      onChange={e => onUpdate(field, e.target.value)} 
      placeholder="-"
    />
  );
});

export default function OrderPanel() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [header, setHeader] = useState({ 
    date: new Date().toISOString().split('T')[0],
    account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '',
    refer_id: 0, refer_name: '',
    dv_re_sph: '', dv_re_cyl: '', dv_re_axis: '', dv_re_pd: '', dv_re_va: '',
    dv_le_sph: '', dv_le_cyl: '', dv_le_axis: '', dv_le_pd: '', dv_le_va: '',
    nv_re_sph: '', nv_re_cyl: '', nv_re_axis: '', nv_re_pd: '', nv_re_va: '',
    nv_le_sph: '', nv_le_cyl: '', nv_le_axis: '', nv_le_pd: '', nv_le_va: '',
    add_re_sph: '', add_le_sph: '', lens_type_note: ''
  });

  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [doctors, setDoctors] = useState([]); 
  const [showModal, setShowModal] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_accounts`).then(res => {
        const allAccounts = Array.isArray(res.data) ? res.data : [];
        setAccounts(allAccounts.filter(a => a.account_type === 'accounts'));
        setDoctors(allAccounts.filter(a => a.account_type === 'doctors'));
    });

    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_sale_details&id=${id}`).then(res => {
        const { header: h, items: i } = res.data;
        setHeader({
          ...h,
          date: h.transaction_date,
          account_name: h.account_name || h.supplier_name,
          mobile: h.bill_number
        });
        setItems(i.map(item => ({ ...item, qty: Math.abs(item.quantity) })));
      });
    }
  }, [id]);

  const handleUpdateHeader = (field, value) => {
    setHeader(prev => ({ ...prev, [field]: value }));
  };

  const handleAccountDropdown = (accId) => {
    const selected = accounts.find(a => parseInt(a.id) === parseInt(accId));
    if (selected) {
      setHeader({ ...header, account_id: selected.id, account_name: selected.name, mobile: selected.mobile, gst_number: selected.gst_number || '', address: selected.address || '', date_of_birth: selected.date_of_birth || '' });
    } else {
      setHeader({ ...header, account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '' });
    }
  };

  const handleReferDropdown = (docId) => {
    const selected = doctors.find(d => parseInt(d.id) === parseInt(docId));
    setHeader({ ...header, refer_id: selected ? selected.id : 0, refer_name: selected ? selected.name : '' });
  };

  const handleSave = async () => {
    if (items.length === 0) return alert("Add items first");
    const total = items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0);
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, {
        header: { ...header, id: id, total_amount: total },
        items: items
      });
      if (res.data.status === 'success') { alert(res.data.message); navigate('/sales-report'); } 
      else { alert("Error: " + res.data.message); }
    } catch (err) { alert("Failed to save order."); }
  };

  const selectProduct = (p) => {
    setItems([...items, { ...p, qty: 1 }]);
    setShowModal(false);
    setQuery('');
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleFocus = (e) => e.target.select();

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-green-600 min-h-screen">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold uppercase">{id ? `Edit Sale Order` : 'New Sale Order'}</h2>
        {id && <button onClick={() => navigate('/sales-report')} className="text-red-500 font-bold">Cancel</button>}
      </div>

      {/* Header Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded border text-left">
        <div>
          <label className="text-[10px] font-bold uppercase text-blue-600">1. Sale Date</label>
          <input type="date" className="w-full border p-2 rounded text-xs bg-yellow-50 font-bold outline-none" value={header.date} onChange={e => handleUpdateHeader('date', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">2. Customer Name</label>
          <select className="w-full border p-2 rounded text-xs bg-white font-bold outline-none" value={header.account_id} onChange={e => handleAccountDropdown(e.target.value)}>
             <option value="0">-- NEW / MANUAL --</option>
             {accounts.map(a => <option key={a.id} value={a.id}>{a.name.toUpperCase()}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">3. Edit Name</label>
          <input className="w-full border p-2 rounded text-xs uppercase font-bold outline-none" value={header.account_name} onChange={e => handleUpdateHeader('account_name', e.target.value)} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">4. Mobile No</label>
          <input className="w-full border p-2 rounded text-xs outline-none" value={header.mobile} onChange={e => handleUpdateHeader('mobile', e.target.value)} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">GSTIN</label>
          <input className="w-full border p-2 rounded text-xs uppercase outline-none" value={header.gst_number} onChange={e => handleUpdateHeader('gst_number', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Date of Birth</label>
          <input type="date" className="w-full border p-2 rounded text-xs outline-none" value={header.date_of_birth} onChange={e => handleUpdateHeader('date_of_birth', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Customer Address</label>
          <input className="w-full border p-2 rounded text-xs outline-none" value={header.address} onChange={e => handleUpdateHeader('address', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-red-600">Referred By (Doctor)</label>
          <select className="w-full border p-2 rounded text-xs bg-white font-bold text-red-700 outline-none" value={header.refer_id} onChange={e => handleReferDropdown(e.target.value)}>
             <option value="0">-- SELF / DIRECT --</option>
             {doctors.map(d => <option key={d.id} value={d.id}>DR. {d.name.toUpperCase()}</option>)}
          </select>
        </div>
      </div>

      {/* Optimized Prescription Matrix Section */}
      <div className="mb-6 border-l border-t border-slate-300 rounded shadow-sm overflow-hidden">
        <div className="bg-slate-800 text-white text-[10px] font-black p-1.5 text-center uppercase tracking-widest">Eye Prescription Matrix</div>
        <div className="grid grid-cols-11 bg-slate-100 border-b border-slate-300 text-[9px] font-bold text-center">
            <div className="col-span-1 p-1 border-r border-slate-300">TYPE</div>
            <div className="col-span-5 p-1 border-r border-slate-300 bg-blue-50 text-blue-700">RIGHT EYE (OD)</div>
            <div className="col-span-5 p-1 bg-green-50 text-green-700">LEFT EYE (OS)</div>
        </div>
        <div className="grid grid-cols-11 bg-slate-50 text-[8px] font-bold text-center uppercase border-b border-slate-300">
            <div className="p-1 border-r border-slate-300"></div>
            <div className="p-1 border-r border-slate-300">SPH</div><div className="p-1 border-r border-slate-300">CYL</div><div className="p-1 border-r border-slate-300">AXIS</div><div className="p-1 border-r border-slate-300">PD</div><div className="p-1 border-r border-slate-300">VA</div>
            <div className="p-1 border-r border-slate-300">SPH</div><div className="p-1 border-r border-slate-300">CYL</div><div className="p-1 border-r border-slate-300">AXIS</div><div className="p-1 border-r border-slate-300">PD</div><div className="p-1">VA</div>
        </div>
        
        {/* DV Row */}
        <div className="grid grid-cols-11 h-8">
            <div className="p-1 bg-slate-100 font-bold text-center text-[10px] border-r border-b border-slate-300 flex items-center justify-center">DV</div>
            <MatrixInput val={header.dv_re_sph} field="dv_re_sph" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_re_cyl} field="dv_re_cyl" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_re_axis} field="dv_re_axis" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_re_pd} field="dv_re_pd" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_re_va} field="dv_re_va" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_le_sph} field="dv_le_sph" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_le_cyl} field="dv_le_cyl" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_le_axis} field="dv_le_axis" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_le_pd} field="dv_le_pd" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.dv_le_va} field="dv_le_va" onUpdate={handleUpdateHeader} />
        </div>
        {/* NV Row */}
        <div className="grid grid-cols-11 h-8">
            <div className="p-1 bg-slate-100 font-bold text-center text-[10px] border-r border-b border-slate-300 flex items-center justify-center">NV</div>
            <MatrixInput val={header.nv_re_sph} field="nv_re_sph" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_re_cyl} field="nv_re_cyl" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_re_axis} field="nv_re_axis" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_re_pd} field="nv_re_pd" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_re_va} field="nv_re_va" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_le_sph} field="nv_le_sph" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_le_cyl} field="nv_le_cyl" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_le_axis} field="nv_le_axis" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_le_pd} field="nv_le_pd" onUpdate={handleUpdateHeader} />
            <MatrixInput val={header.nv_le_va} field="nv_le_va" onUpdate={handleUpdateHeader} />
        </div>
        {/* ADD Row */}
        <div className="grid grid-cols-11 h-8">
            <div className="p-1 bg-slate-100 font-bold text-center text-[10px] border-r border-b border-slate-300 flex items-center justify-center">ADD</div>
            <div className="col-span-5 flex">
              <MatrixInput val={header.add_re_sph} field="add_re_sph" onUpdate={handleUpdateHeader} />
            </div>
            <div className="col-span-5 flex">
              <MatrixInput val={header.add_le_sph} field="add_le_sph" onUpdate={handleUpdateHeader} />
            </div>
        </div>
      </div>

      <div className="flex gap-4 items-center mb-6 bg-slate-50 p-2 border rounded">
          <input className="border-b border-slate-400 text-xs italic flex-1 outline-none bg-transparent" placeholder="Lens / Frame instructions (e.g. Progressive, Blue Cut)..." value={header.lens_type_note} onChange={e=>handleUpdateHeader('lens_type_note', e.target.value)} />
      </div>

      {/* Items Table */}
      <table className="w-full text-left text-xs mb-4">
        <thead className="bg-slate-800 text-white uppercase tracking-tight">
          <tr>
            <th className="p-3">Description</th>
            <th className="p-3">Barcode</th>
            <th className="p-3 text-right">Price ₹</th>
            <th className="p-3 text-center">Qty</th>
            <th className="p-3 text-right">Subtotal</th>
            <th className="p-3 text-center">Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx} className="border-b hover:bg-slate-50 transition">
              <td className="p-3">
                <div className="font-bold uppercase text-blue-700">{item.name}</div>
                <div className="text-[9px] text-slate-400">[{item.product_code}] | {item.brand}</div>
              </td>
              <td className="p-3 font-mono text-slate-500 font-bold">{item.barcode}</td>
              <td className="p-3 text-right">
                <input type="number" className="border p-1 w-20 text-right font-bold rounded outline-none" value={item.sale_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
              </td>
              <td className="p-3 text-center">
                <input type="number" className="border p-1 w-12 text-center rounded outline-none" value={item.qty} onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
              </td>
              <td className="p-3 text-right font-black text-slate-700 text-sm">₹{(item.sale_price * item.qty).toFixed(2)}</td>
              <td className="p-3 text-center">
                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500 font-bold hover:scale-125 transition">✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between items-center bg-slate-50 p-4 border rounded">
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-6 py-2 rounded font-bold shadow-lg uppercase text-xs hover:bg-blue-700 transition">+ SEARCH INVENTORY</button>
        <div className="text-right">
          <p className="text-2xl font-black text-green-700 uppercase leading-none">Total: ₹{items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0).toFixed(2)}</p>
          <button onClick={handleSave} className="mt-2 bg-green-600 text-white px-10 py-3 rounded font-black shadow-lg uppercase transition-all active:scale-95 hover:bg-green-700">Complete Sale</button>
        </div>
      </div>

      {/* PRODUCT SEARCH MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4 text-left">
          <div className="bg-white rounded-lg w-full max-w-xl p-5 shadow-2xl">
            <div className="flex justify-between border-b pb-2 mb-3 text-[10px] font-black uppercase text-slate-400">
               <span>Search Barcode / Code / Name</span>
               <button onClick={() => setShowModal(false)} className="text-xl">&times;</button>
            </div>
            <input autoFocus placeholder="Scan Barcode or Type..." className="w-full border-2 border-blue-500 p-2 rounded outline-none font-bold shadow-inner" 
                   onChange={e => { if(e.target.value.length > 1) axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${e.target.value}`).then(res => setSearchResults(res.data)); }} />
            <div className="mt-3 max-h-64 overflow-y-auto">
              {searchResults.map((p, idx) => (
                <div key={idx} onClick={() => selectProduct(p)} className="p-3 border-b hover:bg-blue-50 cursor-pointer flex justify-between items-center transition">
                  <div>
                    <div className="font-bold text-slate-800 uppercase">{p.name} <span className="text-blue-600">[{p.product_code}]</span></div>
                    <div className="text-[10px] font-mono text-blue-500">BC: {p.barcode}</div>
                  </div>
                  <div className="text-right text-[10px] uppercase font-bold text-slate-400">{p.brand}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}