import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function PurchasePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // 1. Initialize State
  const [header, setHeader] = useState({ 
    transaction_date: new Date().toISOString().split('T')[0], 
    account_id: 0, 
    account_name: '', 
    bill_number: '', 
    gst_number: '', 
    address: '' 
  });
  
  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState('');

  // Helper to generate a unique barcode (YYYYMMDD + 4 random digits)
  const generateBarcode = () => {
    const datePart = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `${datePart}${randomPart}`;
  };

  // 2. Load Master Data & Existing Bill
  useEffect(() => {
  axios.get(`${API_BASE_URL}api?action=get_accounts`)
      .then(res => {
        // FILTER: Only show 'accounts', exclude 'doctors'
        const allData = Array.isArray(res.data) ? res.data : [];
        const onlyAccounts = allData.filter(acc => acc.account_type === 'accounts');
        setAccounts(onlyAccounts);
      })
      .catch(err => console.error("Account load error", err));
      
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_transaction_details&id=${id}`)
        .then(res => {
          if (res.data.header) {
            setHeader(res.data.header);
            setItems(res.data.items.map(i => ({ 
              ...i, 
              qty: i.quantity || 1,
              product_id: i.product_id 
            })));
          }
        });
    }
  }, [id]);

  const handleAccountDropdown = (val) => {
    const accId = parseInt(val);
    const selected = accounts.find(a => parseInt(a.id) === accId);
    if (selected) {
      setHeader({
        ...header,
        account_id: selected.id,
        account_name: selected.name,
        bill_number: selected.mobile,
        gst_number: selected.gst_number || '', 
        address: selected.address || ''
      });
    } else {
      setHeader({ ...header, account_id: 0, account_name: '', bill_number: '', gst_number: '', address: '' });
    }
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleSave = async () => {
    if (items.length === 0) return alert("Please add products.");
    
    const total = items.reduce((acc, curr) => acc + (Number(curr.purchase_price || 0) * Number(curr.qty || 0)), 0);
    
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_purchase`, {
        header: { ...header, id: id, total_amount: total },
        items: items 
      });
      
      if (res.data.status === 'success') {
        alert(res.data.message);
        navigate('/purchase-report');
      } else {
        alert("Server Error: " + res.data.message);
      }
    } catch (err) { 
      console.error(err);
      alert("Network/Save Error"); 
    }
  };

  const selectProduct = (p) => {
    const newItem = {
      ...p,
      product_id: p.id,
      qty: 1,
      barcode: generateBarcode(), // Auto-generate barcode on selection
      purchase_price: p.purchase_price || 0,
      sale_price: p.sale_price || 0
    };
    setItems([...items, newItem]);
    setShowModal(false);
    setSearchResults([]);
    setQuery('');
  };

  const handleFocus = (e) => e.target.select();

  return (
    <div className="p-2 bg-slate-50 min-h-screen">
      {/* HEADER PANEL */}
      <div className="bg-white p-3 rounded shadow-sm mb-3 border-t-4 border-blue-600">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-bold text-blue-600 uppercase">1. Date</label>
            <input 
              type="date" 
              className="border p-2 rounded text-xs w-full bg-yellow-50 font-bold" 
              value={header.transaction_date} 
              onChange={e => setHeader({...header, transaction_date: e.target.value})} 
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">2. Select Account</label>
            <select 
              className="w-full border p-2 rounded text-xs bg-slate-50 outline-none focus:border-blue-500 font-bold"
              value={header.account_id}
              onChange={(e) => handleAccountDropdown(e.target.value)}
            >
              <option value="0">-- NEW / MANUAL ENTRY --</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.mobile})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">3. Account Name</label>
            <input 
              className="w-full border p-2 rounded text-xs outline-none focus:border-blue-500 font-bold uppercase" 
              value={header.account_name} 
              onChange={e => setHeader({...header, account_name: e.target.value})} 
              onFocus={handleFocus}
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">4. Mobile Number</label>
            <input 
              className="w-full border p-2 rounded text-xs outline-none" 
              value={header.bill_number} 
              onChange={e => setHeader({...header, bill_number: e.target.value})} 
              onFocus={handleFocus}
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase">GSTIN (Optional)</label>
            <input className="w-full border p-2 rounded text-xs outline-none uppercase" value={header.gst_number} onChange={e => setHeader({...header, gst_number: e.target.value})} onFocus={handleFocus} />
          </div>

          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Full Address</label>
            <input className="w-full border p-2 rounded text-xs outline-none" value={header.address} onChange={e => setHeader({...header, address: e.target.value})} onFocus={handleFocus} />
          </div>
        </div>
      </div>

      {/* ITEMS TABLE */}
      <div className="bg-white rounded shadow-md overflow-hidden">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-tight">
            <tr>
              <th className="p-2">Product Details</th>
              <th className="p-2">Barcode</th>
              <th className="p-2 text-center">Qty</th>
              <th className="p-2 text-right">Purchase ₹</th>
              <th className="p-2 text-right">Sale (MRP) ₹</th>
              <th className="p-2 text-right">Subtotal ₹</th>
              <th className="p-2 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={idx} className="border-b hover:bg-slate-50 transition">
                <td className="p-2">
                   <div className="font-bold uppercase text-slate-800">{item.name}</div>
                   <div className="text-[9px] text-blue-600 uppercase font-medium">
                      [{item.product_code}] | {item.brand}
                   </div>
                </td>
                <td className="p-2">
                  <div className="flex gap-1">
                    <input 
                      type="text" 
                      className="border p-1 flex-1 text-[10px] font-mono rounded bg-blue-50 outline-none focus:border-blue-400" 
                      value={item.barcode || ''} 
                      onChange={e => updateItem(idx, 'barcode', e.target.value)} 
                      placeholder="Barcode"
                    />
                    <button 
                      type="button"
                      title="Regenerate Barcode"
                      onClick={() => updateItem(idx, 'barcode', generateBarcode())}
                      className="bg-slate-200 hover:bg-slate-300 p-1 rounded transition text-xs"
                    >
                      🔄
                    </button>
                  </div>
                </td>
                <td className="p-2 text-center">
                  <input type="number" className="border w-12 text-center p-1 rounded" value={item.qty} onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
                </td>
                <td className="p-2 text-right">
                  <input type="number" className="border p-1 w-20 text-right font-bold rounded" value={item.purchase_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'purchase_price', e.target.value)} />
                </td>
                <td className="p-2 text-right">
                  <input type="number" className="border p-1 w-20 text-right font-bold rounded text-green-700" value={item.sale_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
                </td>
                <td className="p-2 text-right font-black text-blue-800">
                   ₹{(Number(item.purchase_price || 0) * Number(item.qty || 0)).toFixed(2)}
                </td>
                <td className="p-2 text-center">
                  <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500 font-bold hover:scale-110">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="p-3 bg-slate-50 flex justify-between items-center border-t">
          <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-1.5 rounded font-bold text-xs uppercase shadow-md hover:bg-blue-700">+ Add Product</button>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Bill Amount</span>
            <div className="text-xl font-black text-blue-900">
              ₹{items.reduce((acc, curr) => acc + (Number(curr.purchase_price || 0) * Number(curr.qty || 0)), 0).toFixed(2)}
            </div>
            <button onClick={handleSave} className="mt-1 bg-green-600 text-white px-10 py-2 rounded font-black uppercase shadow-lg hover:bg-green-700 active:scale-95 transition">Save Bill</button>
          </div>
        </div>
      </div>

      {/* SEARCH MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4 text-left">
          <div className="bg-white rounded-lg w-full max-w-xl p-5 shadow-2xl">
            <div className="flex justify-between border-b pb-2 mb-3 font-black uppercase text-[10px] text-slate-500">
               <span>Search Product Master</span>
               <button onClick={() => setShowModal(false)} className="text-xl">&times;</button>
            </div>
            <input 
               autoFocus 
               placeholder="Search SKU, Brand or Name..." 
               className="w-full border-2 border-blue-500 p-2 rounded outline-none font-bold shadow-inner" 
               value={query}
               onChange={e => {
                  setQuery(e.target.value);
                  if(e.target.value.length > 1) {
                    axios.get(`${API_BASE_URL}api?action=search_products_master&q=${e.target.value}`)
                      .then(res => setSearchResults(res.data));
                  }
               }} 
            />
            <div className="mt-3 max-h-60 overflow-y-auto">
              {searchResults.map(p => (
                <div key={p.id} onClick={() => selectProduct(p)} className="p-2 border-b hover:bg-blue-50 cursor-pointer text-xs uppercase flex justify-between items-center group transition">
                  <div>
                    <div className="font-bold text-slate-800 group-hover:text-blue-700">{p.name} <span className="text-slate-400">[{p.product_code}]</span></div>
                    <div className="text-[9px] text-slate-500">{p.brand} | {p.model_name || 'NO MODEL'}</div>
                  </div>
                  <div className="text-right">
                    <span className="bg-slate-100 px-2 py-1 rounded font-bold text-slate-600">Stock: {p.stock_quantity}</span>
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