import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PurchasePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [header, setHeader] = useState({ supplier_name: '', bill_number: '', transaction_date: new Date().toISOString().split('T')[0] });
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState('');

  const searchProducts = async (val) => {
    setQuery(val);
    if (val.length > 1) {
      const res = await axios.get(`${API_BASE_URL}api?action=search_products_master&q=${val}`);
      setSearchResults(res.data);
    }
  };
  
  // 1. Load existing data if 'id' exists (Edit Mode)
  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_transaction_details&id=${id}`)
        .then(res => {
          if (res.data.header) {
            setHeader(res.data.header);
            
            // Map 'quantity' from DB to 'qty' for our frontend table
            const mappedItems = res.data.items.map(i => ({
              ...i,
              qty: i.quantity || 1,
              // Ensure we have product_id for the stock update logic
              product_id: i.product_id 
            }));
            setItems(mappedItems);
          }
        })
        .catch(err => {
          console.error("Failed to load edit data:", err);
          alert("Error loading purchase details");
        });
    }
  }, [id]);

  const selectProduct = (p) => {
    const newItem = {
      ...p,
      product_id: p.id,
      qty: 1,
      purchase_price: p.purchase_price || 0,
      sale_price: p.sale_price || 0,
      gender: p.gender || 'Unisex' 
    };
    setItems([...items, newItem]);
    setShowModal(false);
    setQuery('');
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  // ✅ UPDATED SAVE LOGIC WITH STRICT NAVIGATION GUARD
  const handleSave = async () => {
    if (items.length === 0) {
      alert("Please add at least one product before saving.");
      return;
    }

    const total = items.reduce((acc, curr) => acc + (Number(curr.purchase_price) * Number(curr.qty)), 0);
    
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_purchase`, {
        header: { ...header, id: id, total_amount: total },
        items: items
      });
		//alert(res.data.message);
		console.log(res.data.message);
      // Check for success status from backend
      if (res.data.status === 'success') {
        alert(res.data.message || "Purchase saved successfully!");
        navigate('/purchase-report');
      } else {
		  //alert(res.data.message);
        // ❌ FAILURE: Alert, Console, and Block Navigation
        console.error("Save Operation Failed:", res.data.message);
        alert("Error: " + (res.data.message || "The server rejected the transaction."));
      }
    } catch (err) {
		//alert(res.data.message);
      // ❌ NETWORK/SERVER ERROR
      console.error("Critical System Error:", err);
      alert("Network Error: Could not connect to the server. Check your console for details.");
    }
  };

  const handleFocus = (e) => e.target.select();

  return (
    <div className="p-4 bg-slate-50 min-h-screen">
      <div className="bg-white p-4 rounded shadow-sm mb-4 border-t-4 border-blue-600">
        <h2 className="text-lg font-black text-slate-800 mb-4">{id ? 'EDIT PURCHASE' : 'NEW PURCHASE INWARD'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input placeholder="Supplier" className="border p-2 rounded text-sm outline-none focus:border-blue-500" value={header.supplier_name} onChange={e => setHeader({...header, supplier_name: e.target.value})} onFocus={handleFocus} />
          <input placeholder="Bill No" className="border p-2 rounded text-sm outline-none focus:border-blue-500" value={header.bill_number} onChange={e => setHeader({...header, bill_number: e.target.value})} onFocus={handleFocus} />
          <input type="date" className="border p-2 rounded text-sm" value={header.transaction_date} onChange={e => setHeader({...header, transaction_date: e.target.value})} />
        </div>
      </div>

      <div className="bg-white rounded shadow-md overflow-hidden">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-wider">
            <tr>
              <th className="p-3">Type/Code</th>
              <th className="p-3">Product Name</th>
              <th className="p-3 text-center">Gender</th>
              <th className="p-3">Purchase ₹</th>
              <th className="p-3">Retail ₹</th>
              <th className="p-3 text-center">Qty</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={idx} className="border-b hover:bg-slate-50 transition">
                <td className="p-3">
                  <span className="font-bold text-blue-700">{item.product_code}</span>
                  <div className="text-[9px] text-slate-400 uppercase">{item.product_type}</div>
                </td>
                <td className="p-3">
                  <div className="font-bold uppercase text-slate-700">{item.name}</div>
                  <div className="text-[9px] text-slate-400">{item.brand} | {item.size}</div>
                </td>
                <td className="p-3 text-center uppercase font-bold text-slate-500">{item.gender}</td>
                <td className="p-3">
                  <input type="number" className="border p-1 w-20 text-right" value={item.purchase_price} 
                    onFocus={handleFocus} onChange={e => updateItem(idx, 'purchase_price', e.target.value)} />
                </td>
                <td className="p-3">
                  <input type="number" className="border p-1 w-20 text-right" value={item.sale_price} 
                    onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
                </td>
                <td className="p-3 text-center">
                  <input type="number" className="border p-1 w-12 text-center" value={item.qty} 
                    onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
                </td>
                <td className="p-3 text-right font-black text-blue-800">₹{(item.purchase_price * item.qty).toFixed(2)}</td>
                <td className="p-3 text-center">
                  <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500 font-bold hover:scale-125 transition">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="p-4 bg-slate-100 flex justify-between items-center">
          <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-5 py-2 rounded font-bold text-xs shadow-lg hover:bg-blue-700">+ SEARCH PRODUCT</button>
          <div className="flex gap-8 items-center">
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Net Total</span>
              <div className="text-xl font-black text-blue-900">₹{items.reduce((acc, curr) => acc + (curr.purchase_price * curr.qty), 0).toFixed(2)}</div>
            </div>
            <button onClick={handleSave} className="bg-green-600 text-white px-8 py-2.5 rounded font-bold shadow-lg hover:bg-green-700 transition-all uppercase">SAVE BILL</button>
          </div>
        </div>
      </div>

      {/* SEARCH MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[70] p-4">
          <div className="bg-white rounded-lg w-full max-w-xl p-5 shadow-2xl">
            <div className="flex justify-between border-b pb-2 mb-4">
              <h3 className="text-xs font-black uppercase text-slate-500">Master Search</h3>
              <button onClick={() => setShowModal(false)} className="text-xl font-bold">&times;</button>
            </div>
            <input autoFocus placeholder="Search Code or Name..." 
              className="w-full border-2 border-blue-500 p-2.5 rounded-lg outline-none font-bold shadow-inner" 
              value={query} onChange={e => searchProducts(e.target.value)} onFocus={handleFocus} />
            <div className="mt-4 max-h-72 overflow-y-auto custom-scrollbar">
              {searchResults.map(p => (
                <div key={p.id} onClick={() => selectProduct(p)} className="p-3 border-b hover:bg-blue-50 cursor-pointer flex justify-between items-center transition">
                  <div>
                    <div className="font-bold text-slate-800 uppercase">{p.name} <span className="text-blue-600">[{p.product_code}]</span></div>
                    <div className="text-[10px] text-slate-400 uppercase">{p.brand} | {p.product_type} | {p.gender}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-slate-300 text-[10px]">STOCK</div>
                    <div className="font-bold text-blue-600">{p.stock_quantity}</div>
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