import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function OrderPanel() {
  const { id } = useParams();
  const navigate = useNavigate();

  // 1. Header State
  const [header, setHeader] = useState({ 
    customer_name: '', 
    mobile: '', 
    date: new Date().toISOString().split('T')[0] 
  });

  // 2. Items State
  const [items, setItems] = useState([]);
  
  // 3. Search Modal State
  const [showModal, setShowModal] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState('');

  // Search Logic
  const searchProducts = async (val) => {
    setQuery(val);
    if (val.length > 1) {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master&q=${val}`);
        setSearchResults(res.data);
      } catch (err) {
        console.error("Search failed", err);
      }
    }
  };

  // ✅ Updated selectProduct: Spreads all master data fields into the row
  const selectProduct = (p) => {
    const newItem = {
      ...p, // Captures material, shape, gender, etc.
      product_id: p.id,
      qty: 1,
      purchase_price: p.purchase_price || 0,
      sale_price: p.sale_price || 0,
    };
    setItems([...items, newItem]);
    setShowModal(false);
    setQuery('');
    setSearchResults([]);
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  // Load Sale Details for Edit
  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_sale_details&id=${id}`)
        .then(res => {
          const { header: h, items: i } = res.data;
          setHeader({
            customer_name: h.supplier_name,
            mobile: h.bill_number,
            date: h.transaction_date
          });
          setItems(i.map(item => ({ ...item, qty: Math.abs(item.quantity) })));
        });
    }
  }, [id]);

  // ✅ Updated handleSave: Detailed Payload
  const handleSave = async () => {
    if (items.length === 0) return alert("Add items first");
    
    const total = items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0);

    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, {
        header: { ...header, id: id, total_amount: total },
        items: items // Sending full item objects including material/shape/color
      });

      if (res.data.status === 'success') {
        alert(res.data.message);
        navigate('/sales-report');
      } else {
        alert("Error: " + res.data.message);
      }
    } catch (err) {
      alert("Failed to save order.");
    }
  };

  const handleFocus = (e) => e.target.select();

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-green-600">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold uppercase">{id ? 'Edit Sale Order' : 'New Sale Order'}</h2>
        {id && <button onClick={() => navigate('/sales-report')} className="text-red-500 font-bold">Cancel</button>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-slate-50 p-4 rounded border">
        <div className="flex flex-col">
          <label className="text-[10px] font-bold uppercase text-slate-500">Customer Name</label>
          <input className="border p-2 rounded" value={header.customer_name} onChange={e => setHeader({...header, customer_name: e.target.value})} onFocus={handleFocus} />
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-bold uppercase text-slate-500">Mobile No</label>
          <input className="border p-2 rounded" value={header.mobile} onChange={e => setHeader({...header, mobile: e.target.value})} onFocus={handleFocus} />
        </div>
        <div className="flex flex-col">
          <label className="text-[10px] font-bold uppercase text-slate-500">Date</label>
          <input type="date" className="border p-2 rounded" value={header.date} onChange={e => setHeader({...header, date: e.target.value})} />
        </div>
      </div>

      <table className="w-full text-left text-xs mb-4">
        <thead className="bg-slate-800 text-white uppercase">
          <tr>
            <th className="p-3">Type/Code</th>
            <th className="p-3">Product Name</th>
            <th className="p-3 text-right">Sale Price ₹</th>
            <th className="p-3 text-center">Qty</th>
            <th className="p-3 text-right">Subtotal</th>
            <th className="p-3 text-center">Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx} className="border-b hover:bg-slate-50">
              <td className="p-3 font-bold text-blue-700">
                {item.product_code} <br/> <span className="text-[9px] text-slate-400 font-normal uppercase">{item.product_type}</span>
              </td>
              <td className="p-3 uppercase">
                <span className="font-bold">{item.name}</span> <br/>
                <span className="text-[9px] text-slate-400">{item.brand} | {item.size} | {item.color}</span>
              </td>
              <td className="p-3 text-right">
                <input type="number" className="border p-1 w-20 text-right" value={item.sale_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
              </td>
              <td className="p-3 text-center">
                <input type="number" className="border p-1 w-12 text-center" value={item.qty} onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
              </td>
              <td className="p-3 text-right font-black">₹{(item.sale_price * item.qty).toFixed(2)}</td>
              <td className="p-3 text-center">
                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500">✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between items-center bg-slate-50 p-4 border rounded">
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-6 py-2 rounded font-bold shadow-lg">+ Search Product</button>
        <div className="text-right">
          <p className="text-2xl font-black text-green-700 uppercase">Total: ₹{items.reduce((sum, i) => sum + (Number(i.sale_price) * Number(i.qty)), 0).toFixed(2)}</p>
          <button onClick={handleSave} className="mt-2 bg-green-600 text-white px-10 py-2 rounded font-black shadow-lg uppercase">Complete Sale</button>
        </div>
      </div>

      {/* SEARCH MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[70] p-4">
          <div className="bg-white rounded-lg w-full max-w-xl p-5 shadow-2xl">
            <div className="flex justify-between border-b pb-2 mb-4 uppercase text-xs font-black">
              <span>Find Product in Master</span>
              <button onClick={() => setShowModal(false)} className="text-xl">&times;</button>
            </div>
            <input autoFocus placeholder="Enter SKU or Name..." className="w-full border-2 border-blue-500 p-2 rounded shadow-inner mb-4" value={query} onChange={e => searchProducts(e.target.value)} onFocus={handleFocus} />
            <div className="max-h-60 overflow-y-auto">
              {searchResults.map(p => (
                <div key={p.id} onClick={() => selectProduct(p)} className="p-3 border-b hover:bg-blue-50 cursor-pointer flex justify-between items-center transition text-xs">
                  <div>
                    <div className="font-bold text-slate-800 uppercase">{p.name} <span className="text-blue-600">[{p.product_code}]</span></div>
                    <div className="text-[10px] text-slate-400 uppercase">{p.brand} | {p.product_type} | {p.gender}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-blue-600 text-[10px]">IN STOCK: {p.stock_quantity}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}