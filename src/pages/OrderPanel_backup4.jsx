import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function OrderPanel() {
  const { id } = useParams();
  const navigate = useNavigate();

  // 1. Unified State
  const [header, setHeader] = useState({ 
    date: new Date().toISOString().split('T')[0],
    account_id: 0,
    account_name: '',
    mobile: '',
    gst_number: '',
    address: '',
    date_of_birth: ''
  });

  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState('');

  // 2. Load Initial Data
  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_accounts`).then(res => setAccounts(res.data));
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_sale_details&id=${id}`).then(res => {
        const { header: h, items: i } = res.data;
        setHeader({
          date: h.transaction_date,
          account_id: h.account_id || 0,
          account_name: h.account_name || h.supplier_name,
          mobile: h.bill_number,
          gst_number: h.gst_number || '',
          address: h.address || '',
          date_of_birth: h.date_of_birth || ''
        });
        setItems(i.map(item => ({ ...item, qty: Math.abs(item.quantity) })));
      });
    }
  }, [id]);

  const handleAccountDropdown = (accId) => {
    const selected = accounts.find(a => parseInt(a.id) === parseInt(accId));
    if (selected) {
      setHeader({
        ...header,
        account_id: selected.id,
        account_name: selected.name,
        mobile: selected.mobile,
        gst_number: selected.gst_number || '',
        address: selected.address || '',
        date_of_birth: selected.date_of_birth || ''
      });
    } else {
      setHeader({ ...header, account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '' });
    }
  };

  const handleSave = async () => {
    if (items.length === 0) return alert("Add items first");
    const total = items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0);
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, {
        header: { ...header, id: id, total_amount: total },
        items: items
      });
      if (res.data.status === 'success') {
        alert(res.data.message);
        navigate('/sales-report');
      } else { alert("Error: " + res.data.message); }
    } catch (err) { alert("Failed to save order."); }
  };

  const selectProduct = (p) => {
    setItems([...items, { ...p, product_id: p.id, qty: 1 }]);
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded border">
        <div>
          <label className="text-[10px] font-bold uppercase text-blue-600">1. Sale Date</label>
          <input type="date" className="w-full border p-2 rounded text-xs bg-yellow-50 font-bold" value={header.date} onChange={e => setHeader({...header, date: e.target.value})} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">2. Account ID</label>
          <select className="w-full border p-2 rounded text-xs bg-white font-bold" value={header.account_id} onChange={e => handleAccountDropdown(e.target.value)}>
             <option value="0">-- NEW CUSTOMER --</option>
             {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.mobile})</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">3. Customer Name</label>
          <input className="w-full border p-2 rounded text-xs uppercase font-bold" value={header.account_name} onChange={e => setHeader({...header, account_name: e.target.value})} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">4. Mobile No</label>
          <input className="w-full border p-2 rounded text-xs" value={header.mobile} onChange={e => setHeader({...header, mobile: e.target.value})} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">GSTIN</label>
          <input className="w-full border p-2 rounded text-xs uppercase" value={header.gst_number} onChange={e => setHeader({...header, gst_number: e.target.value})} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Date of Birth</label>
          <input type="date" className="w-full border p-2 rounded text-xs" value={header.date_of_birth} onChange={e => setHeader({...header, date_of_birth: e.target.value})} />
        </div>
        <div className="md:col-span-2">
          <label className="text-[10px] font-bold uppercase text-slate-500">Customer Address</label>
          <input className="w-full border p-2 rounded text-xs" value={header.address} onChange={e => setHeader({...header, address: e.target.value})} />
        </div>
      </div>

      <table className="w-full text-left text-xs mb-4">
        <thead className="bg-slate-800 text-white uppercase tracking-tight">
          <tr>
            <th className="p-3">Product Description</th>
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
                <div className="text-[9px] text-slate-400">[{item.product_code}] | {item.brand} | {item.size}</div>
              </td>
              <td className="p-3 text-right">
                <input type="number" className="border p-1 w-20 text-right font-bold" value={item.sale_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
              </td>
              <td className="p-3 text-center">
                <input type="number" className="border p-1 w-12 text-center" value={item.qty} onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
              </td>
              <td className="p-3 text-right font-black text-slate-700 text-sm">₹{(item.sale_price * item.qty).toFixed(2)}</td>
              <td className="p-3 text-center">
                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500 font-bold hover:scale-125">✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between items-center bg-slate-50 p-4 border rounded">
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-6 py-2 rounded font-bold shadow-lg uppercase text-xs">+ SEARCH PRODUCT</button>
        <div className="text-right">
          <p className="text-2xl font-black text-green-700 uppercase">Total: ₹{items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0).toFixed(2)}</p>
          <button onClick={handleSave} className="mt-2 bg-green-600 text-white px-10 py-3 rounded font-black shadow-lg uppercase transition-all active:scale-95">Complete Sale</button>
        </div>
      </div>

      {/* PRODUCT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4 text-left">
          <div className="bg-white rounded-lg w-full max-w-xl p-5 shadow-2xl">
            <div className="flex justify-between border-b pb-2 mb-3 text-[10px] font-black uppercase text-slate-400">
               <span>Search Inventory</span>
               <button onClick={() => setShowModal(false)} className="text-xl">&times;</button>
            </div>
            <input autoFocus placeholder="Enter Name or SKU..." className="w-full border-2 border-blue-500 p-2 rounded outline-none font-bold" 
                   onChange={e => { if(e.target.value.length > 1) axios.get(`${API_BASE_URL}api?action=search_products_master&q=${e.target.value}`).then(res => setSearchResults(res.data)); }} />
            <div className="mt-3 max-h-64 overflow-y-auto">
              {searchResults.map(p => (
                <div key={p.id} onClick={() => selectProduct(p)} className="p-2 border-b hover:bg-blue-50 cursor-pointer text-xs uppercase flex justify-between">
                  <div><b>{p.name}</b> <span className="text-blue-500 ml-2">[{p.product_code}]</span></div>
                  <div className="font-bold text-slate-300">STOCK: {p.stock_quantity}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}