import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useRef } from 'react';
export default function PurchasePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [header, setHeader] = useState({
    transaction_date: new Date().toISOString().split('T')[0],
    account_id: 0,
    account_name: '',
    bill_number: '',
    purchase_bill_number: '',   // ← ADD THIS
    gst_number: '',
    address: ''
  });

  const [items, setItems] = useState([]);
  const [gstOn, setGstOn] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [accSearch, setAccSearch] = useState('');
const [showAccDrop, setShowAccDrop] = useState(false);
const accRef = useRef(null);
  const [showModal, setShowModal] = useState(false);
  const [manualForm, setManualForm] = useState({
  product_type: 'Frame',
  name: '', product_code: '', brand: '', model_name: '',
  color: '', size: '', material: '', shape: '',
  lens_type: '', volume: '', product_notes: '',
  purchase_price: '', sale_price: '',
  qty: 1, barcode: '', product_id: null
});
const [codeSearchResults, setCodeSearchResults] = useState([]);
const [showCodeDropdown, setShowCodeDropdown] = useState(false);
const codeSearchTimer = useRef(null);
  const generateBarcode = () => {
    const datePart = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `${datePart}${randomPart}`;
  };

useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_company`)
    .then(res => { if (res.data && res.data.id) setGstOn(Number(res.data.gst_enabled) !== 0); })
    .catch(() => {});
  axios.get(`${API_BASE_URL}api?action=get_accounts`)
    .then(res => {
      const allData = Array.isArray(res.data) ? res.data : [];
      setAccounts(allData.filter(acc => acc.account_type === 'accounts'));
    });

  const handleOutside = (e) => {
    if (accRef.current && !accRef.current.contains(e.target)) {
      setShowAccDrop(false);
    }
  };
  document.addEventListener('mousedown', handleOutside);

  if (id) {
    axios.get(`${API_BASE_URL}api?action=get_transaction_details&id=${id}`)
      .then(res => {
        if (res.data.header) {
          setHeader(res.data.header);
          // Pre-fill the account search box with the saved account name
          setAccSearch(`${res.data.header.account_name} (${res.data.header.bill_number})`);
          setItems(res.data.items.map(i => ({
            ...i,
            qty: i.quantity || 1,
            product_id: i.product_id
          })));
        }
      });
  }

  // Cleanup must be LAST, after all code
  return () => document.removeEventListener('mousedown', handleOutside);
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
        navigate('/detailed-purchase-report');
      } else {
        alert("Server Error: " + res.data.message);
      }
    } catch (err) {
      alert("Network/Save Error");
    }
  };

  // const handleManualAdd = async (e) => {
  //   e.preventDefault();
  //   try {
  //     const saveRes = await axios.post(`${API_BASE_URL}api?action=save_product`, manualForm);
  //     if (saveRes.data.status === 'success') {
  //       const fetchRes = await axios.get(`${API_BASE_URL}api?action=get_product_by_code&code=${manualForm.product_code}`);
  //       if (fetchRes.data.status === 'success') {
  //         const newProduct = fetchRes.data.data;
  //         setItems([...items, {
  //           ...newProduct,
  //           product_id: newProduct.id,
  //           qty: 1,
  //           barcode: generateBarcode(),
  //           purchase_price: manualForm.purchase_price || newProduct.purchase_price || 0,
  //           sale_price: manualForm.sale_price || newProduct.sale_price || 0
  //         }]);
  //       }
  //       closeModal();
  //     } else {
  //       alert("Error saving product: " + saveRes.data.message);
  //     }
  //   } catch (err) {
  //     alert("Error saving product");
  //   }
  // };
const handleManualAdd = async (e) => {
  e.preventDefault();
  try {
    // Strip internal fields that don't belong in the products table
    const { product_id, id: _id, barcode, qty, ...productData } = manualForm;

// If editing (has product_id), pass it as 'id' so PHP does UPDATE not INSERT
const payload = product_id ? { ...productData, id: product_id } : productData;

const saveRes = await axios.post(`${API_BASE_URL}api?action=save_product`, payload);
    if (saveRes.data.status === 'success') {
      if (product_id) {
        // Editing existing item — skip re-fetch, use form data directly
        setItems([...items, {
          ...manualForm,
          product_id: product_id,
          qty:        Number(qty) || 1,
          barcode:    barcode || generateBarcode(),
          purchase_price: Number(manualForm.purchase_price) || 0,
          sale_price:     Number(manualForm.sale_price)     || 0,
        }]);
        closeModal();
      } else {
        // New product — fetch to get the newly assigned ID
        // const fetchRes = await axios.get(`${API_BASE_URL}api?action=get_product_by_code&code=${manualForm.product_code}`);
        const fetchRes = await axios.get(`${API_BASE_URL}api?action=get_product_by_code&code=${manualForm.product_code}&type=${manualForm.product_type}`);
        if (fetchRes.data.status === 'success') {
          const newProduct = fetchRes.data.data;
          setItems([...items, {
            ...newProduct,
            product_id:     newProduct.id,
            qty:            Number(manualForm.qty) || 1,
            barcode:        generateBarcode(),
            purchase_price: manualForm.purchase_price || newProduct.purchase_price || 0,
            sale_price:     manualForm.sale_price     || newProduct.sale_price     || 0,
          }]);
        }
        closeModal();
      }
    } else {
      alert("Error saving product: " + saveRes.data.message);
    }
  } catch (err) {
    alert("Error saving product");
  }
};
  const closeModal = () => {
  setShowModal(false);
  setManualForm({
    product_type: 'Frame', name: '', product_code: '', brand: '', model_name: '',
    color: '', size: '', material: '', shape: '', lens_type: '', volume: '',
    product_notes: '', purchase_price: '', sale_price: '',
    qty: 1, barcode: '', product_id: null
  });
};
const editItem = (index) => {
  const item = items[index];
  setManualForm({
    product_type:   item.product_type   || 'Frame',
    name:           item.name           || '',
    product_code:   item.product_code   || '',
    brand:          item.brand          || '',
    model_name:     item.model_name     || '',
    color:          item.color          || '',
    size:           item.size           || '',
    material:       item.material       || '',
    shape:          item.shape          || '',
    lens_type:      item.lens_type      || '',
    volume:         item.volume         || '',
    product_notes:  item.product_notes  || '',
    purchase_price: item.purchase_price || '',
    sale_price:     item.sale_price     || '',
    // preserve internal fields
    id:         item.id,
    product_id: item.product_id,
    barcode:    item.barcode || '',
    qty:        item.qty || 1,
  });
  // Remove item from list so it goes back into the modal
  setItems(items.filter((_, i) => i !== index));
  setShowModal(true);
};
  const handleFocus = (e) => e.target.select();
const handleProductCodeChange = async (val) => {
  setManualForm({ ...manualForm, product_code: val });
  clearTimeout(codeSearchTimer.current);

  if (val.length < 2) {
    setShowCodeDropdown(false);
    setCodeSearchResults([]);
    return;
  }

  codeSearchTimer.current = setTimeout(async () => {
    try {
      // Search suggestions dropdown
      const searchRes = await axios.get(`${API_BASE_URL}api?action=search_products_master&q=${val}`);
      if (Array.isArray(searchRes.data) && searchRes.data.length > 0) {
        setCodeSearchResults(searchRes.data);
        setShowCodeDropdown(true);
      } else {
        setCodeSearchResults([]);
        setShowCodeDropdown(false);
      }

      // Exact match → auto-fill all fields
      // const exactRes = await axios.get(`${API_BASE_URL}api?action=get_product_by_code&code=${val}`);
      // if (exactRes.data.status === 'success') {
      //   const p = exactRes.data.data;
      //   setManualForm({
      //     product_type:   p.product_type   || 'Frame',
      //     name:           p.name           || '',
      //     product_code:   p.product_code   || val,
      //     brand:          p.brand          || '',
      //     model_name:     p.model_name     || '',
      //     color:          p.color          || '',
      //     size:           p.size           || '',
      //     material:       p.material       || '',
      //     shape:          p.shape          || '',
      //     lens_type:      p.lens_type      || '',
      //     volume:         p.volume         || '',
      //     product_notes:  p.product_notes  || '',
      //     purchase_price: p.purchase_price || '',
      //     sale_price:     p.sale_price     || '',
      //   });
      //   setShowCodeDropdown(false);
      // }
    } catch (err) {
      console.error('Code lookup error', err);
    }
  }, 500);
};

const selectCodeSuggestion = (product) => {
  setManualForm({
    product_type:   product.product_type   || 'Frame',
    name:           product.name           || '',
    product_code:   product.product_code   || '',
    brand:          product.brand          || '',
    model_name:     product.model_name     || '',
    color:          product.color          || '',
    size:           product.size           || '',
    material:       product.material       || '',
    shape:          product.shape          || '',
    lens_type:      product.lens_type      || '',
    volume:         product.volume         || '',
    product_notes:  product.product_notes  || '',
    purchase_price: product.purchase_price || '',
    sale_price:     product.sale_price     || '',
  });
  setShowCodeDropdown(false);
};

  const taxRateOf = (t) => (t === 'Frame' || t === 'Sunglasses') ? 18 : 5;
  const billTotal = items.reduce((s, i) => s + Number(i.purchase_price || 0) * Number(i.qty || 0), 0);
  const billTaxable = items.reduce((s, i) => {
    const line = Number(i.purchase_price || 0) * Number(i.qty || 0);
    return s + line / (1 + taxRateOf(i.product_type) / 100);
  }, 0);
  const billTax = billTotal - billTaxable;

const filteredAccounts = accounts.filter(a =>
  a.name.toLowerCase().includes(accSearch.toLowerCase()) ||
  (a.mobile || '').includes(accSearch)
);
  return (
    <div className="p-2 bg-slate-50 min-h-screen">

      {/* HEADER PANEL */}
      <div className="bg-white p-3 rounded shadow-sm mb-3 border-t-4 border-blue-600">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-bold text-blue-600 uppercase">1. Date</label>
            <input type="date" className="border p-2 rounded text-xs w-full bg-yellow-50 font-bold"style={{
      backgroundColor: "#c3c6fe",
      color: "#000",              // 🔥 makes date text visible
      WebkitTextFillColor: "#000" // 🔥 important for Chrome
    }}
              value={header.transaction_date}
              onChange={e => setHeader({ ...header, transaction_date: e.target.value })} />
          </div>
         <div ref={accRef} className="relative">
  <label className="text-[10px] font-bold text-slate-500 uppercase">2. Select Account</label>
  <input
    className="w-full border p-2 rounded text-black text-xs bg-slate-50 outline-none focus:border-blue-500 font-bold"
    placeholder="Search account name or mobile..."
    value={accSearch}
    onChange={e => {
      setAccSearch(e.target.value);
      setShowAccDrop(true);
      // If cleared, reset header account fields
      if (!e.target.value) {
        setHeader({ ...header, account_id: 0, account_name: '', bill_number: '', gst_number: '', address: '' });
      }
    }}
    onFocus={() => setShowAccDrop(true)}
  />
  {showAccDrop && (
    <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded shadow-xl max-h-52 overflow-y-auto">
      {/* Manual Entry Option */}
      <div
        onMouseDown={() => {
          setAccSearch('');
          setHeader({ ...header, account_id: 0, account_name: '', bill_number: '', gst_number: '', address: '' });
          setShowAccDrop(false);
        }}
        className="px-3 py-2 text-xs cursor-pointer hover:bg-slate-100 border-b font-bold text-slate-500 italic"
      >
        -- NEW / MANUAL ENTRY --
      </div>
      {filteredAccounts.length > 0 ? filteredAccounts.map(a => (
        <div
          key={a.id}
          onMouseDown={() => {
            handleAccountDropdown(a.id);
            setAccSearch(`${a.name} (${a.mobile})`);
            setShowAccDrop(false);
          }}
          className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0"
        >
          <span className="font-bold uppercase text-slate-800">{a.name}</span>
          <span className="text-slate-400 ml-2 font-mono">{a.mobile}</span>
        </div>
      )) : (
        <div className="px-3 py-3 text-xs text-slate-400 italic text-center">No accounts found</div>
      )}
    </div>
  )}
</div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">3. Account Name</label>
            <input className="w-full border p-2 rounded text-black text-xs outline-none focus:border-blue-500 font-bold uppercase"
              value={header.account_name}
              onChange={e => setHeader({ ...header, account_name: e.target.value })}
              onFocus={handleFocus} />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">4. Mobile Number</label>
            <input className="w-full border p-2 rounded text-black text-xs outline-none"
              value={header.bill_number}
              onChange={e => setHeader({ ...header, bill_number: e.target.value })}
              onFocus={handleFocus} />
          </div>
          <div>
  <label className="text-[10px] font-bold text-slate-500 uppercase">5. Bill / Ref Number</label>
  <input
    className="w-full border p-2 rounded text-black text-xs outline-none focus:border-blue-500 font-bold uppercase"
    placeholder="Supplier bill / reference no."
    value={header.purchase_bill_number}
    onChange={e => setHeader({ ...header, purchase_bill_number: e.target.value })}
    onFocus={handleFocus}
  />
</div>
          <div className="md:col-span-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">GSTIN (Optional)</label>
            <input className="w-full border p-2 rounded text-black text-xs outline-none uppercase"
              value={header.gst_number}
              onChange={e => setHeader({ ...header, gst_number: e.target.value })}
              onFocus={handleFocus} />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Full Address</label>
            <input className="w-full border p-2 rounded text-black text-xs outline-none"
              value={header.address}
              onChange={e => setHeader({ ...header, address: e.target.value })}
              onFocus={handleFocus} />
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
            {items.length === 0 && (
              <tr>
                <td colSpan="7" className="p-6 text-center text-slate-400 italic text-xs">
                  No products added yet. Click "+ Add Product" to begin.
                </td>
              </tr>
            )}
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
                    <input type="text"
                      className="border p-1 flex-1 text-[10px] font-mono rounded bg-blue-50 outline-none focus:border-blue-400"
                      value={item.barcode || ''}
                      onChange={e => updateItem(idx, 'barcode', e.target.value)}
                      placeholder="Barcode" />
                    <button type="button" title="Regenerate Barcode"
                      onClick={() => updateItem(idx, 'barcode', generateBarcode())}
                      className="bg-slate-200 hover:bg-slate-300 p-1 rounded transition text-xs">🔄</button>
                  </div>
                </td>
                <td className="p-2 text-center">
                  <input type="number" className="border w-12 text-center p-1 rounded"
                    value={item.qty} onFocus={handleFocus}
                    onChange={e => updateItem(idx, 'qty', e.target.value)} />
                </td>
                <td className="p-2 text-right">
                  <input type="number" className="border p-1 w-20 text-right font-bold rounded"
                    value={item.purchase_price} onFocus={handleFocus}
                    onChange={e => updateItem(idx, 'purchase_price', e.target.value)} />
                </td>
                <td className="p-2 text-right">
                  <input type="number" className="border p-1 w-20 text-right font-bold rounded text-green-700"
                    value={item.sale_price} onFocus={handleFocus}
                    onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
                </td>
                <td className="p-2 text-right font-black text-blue-800">
                  ₹{(Number(item.purchase_price || 0) * Number(item.qty || 0)).toFixed(2)}
                </td>
               <td className="p-2 text-center">
  <div className="flex justify-center gap-2">
    <button
      onClick={() => editItem(idx)}
      className="text-blue-500 font-bold hover:scale-110 transition"
      title="Edit Item"
    >📝</button>
    <button
      onClick={() => setItems(items.filter((_, i) => i !== idx))}
      className="text-red-500 font-bold hover:scale-110 transition"
    >✕</button>
  </div>
</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="p-3 bg-slate-50 flex justify-between items-center border-t">
          <button onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-1.5 rounded font-bold text-xs uppercase shadow-md hover:bg-blue-700">
            + Add Product
          </button>
          <div className="text-right">
                        {gstOn && items.length > 0 && (
              <div className="text-xs font-bold text-slate-600 mb-1">
                <div>Taxable: ₹{billTaxable.toFixed(2)}</div>
                <div className="text-orange-600">GST / Tax: ₹{billTax.toFixed(2)}</div>
              </div>
            )}
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Bill Amount</span>
            <div className="text-xl font-black text-blue-900">
              ₹{items.reduce((acc, curr) => acc + (Number(curr.purchase_price || 0) * Number(curr.qty || 0)), 0).toFixed(2)}
            </div>
            <button onClick={handleSave}
              className="mt-1 bg-green-600 text-white px-10 py-2 rounded font-black uppercase shadow-lg hover:bg-green-700 active:scale-95 transition">
              Save Bill
            </button>
          </div>
        </div>
      </div>

      {/* ===== PRODUCT MODAL ===== */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl shadow-2xl max-h-[90vh] flex flex-col">

            {/* Modal Header */}
            <div className="p-3 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="font-black text-slate-800 text-sm uppercase">Product Entry</h3>
              <button type="button" onClick={closeModal}
                className="text-slate-400 text-xl font-bold hover:text-slate-600">&times;</button>
            </div>

            <form onSubmit={handleManualAdd} className="overflow-y-auto">
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Product Category */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Product Category</label>
                  <select className="border p-2 rounded text-black text-xs bg-slate-50 font-bold"
                    value={manualForm.product_type}
                    onChange={e => setManualForm({ ...manualForm, product_type: e.target.value })}>
                    <option value="Frame">Frame</option>
                    <option value="Lens">Lens</option>
                    <option value="Contact Lens">Contact Lens</option>
                    <option value="Sunglasses">Sunglasses</option>
                    <option value="Solutions">Solutions</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                {/* Display Name */}
                <div className="md:col-span-2 flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Display Name (Full Title)</label>
                  <input required
                    className="border p-2 rounded text-black text-xs font-bold uppercase"
                    placeholder="e.g. RAY-BAN AVIATOR GOLD 58"
                    value={manualForm.name}
                    onChange={e => setManualForm({ ...manualForm, name: e.target.value })} />
                </div>

                {/* Common Fields */}
                {/* Product Code — with auto-fetch */}
<div className="flex flex-col relative">
  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
    Product Code <span className="text-blue-400 normal-case font-normal">● auto-fill</span>
  </label>
  <input
    required
    className="border p-2 rounded text-black text-xs font-mono"
    placeholder="e.g. RB3025-001"
    value={manualForm.product_code}
    onChange={e => handleProductCodeChange(e.target.value)}
    onBlur={() => setTimeout(() => setShowCodeDropdown(false), 200)}
    autoComplete="off"
  />
  {showCodeDropdown && codeSearchResults.length > 0 && (
    <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded shadow-lg max-h-48 overflow-y-auto">
      {codeSearchResults.map((p, i) => (
        <div key={i}
          onMouseDown={() => selectCodeSuggestion(p)}
          className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0">
          <span className="font-mono font-bold text-blue-700">{p.product_code}</span>
          <span className="text-slate-500 ml-2">{p.name}</span>
          <span className="text-slate-400 ml-1">| {p.brand}</span>
        </div>
      ))}
    </div>
  )}
</div>

{/* Remaining common fields (brand, model_name, color, size) */}
{[
  { label: 'Brand', key: 'brand' },
  { label: 'Model Name', key: 'model_name' },
  { label: 'Color', key: 'color' },
  { label: 'Size', key: 'size' },
].map(({ label, key }) => (
  <div key={key} className="flex flex-col">
    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">{label}</label>
    <input
      className="border p-2 rounded text-black text-xs"
      value={manualForm[key]}
      onChange={e => setManualForm({ ...manualForm, [key]: e.target.value })} />
  </div>
))}

                {/* Purchase Price */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-blue-600 uppercase mb-1">Purchase Price ₹</label>
                  <input type="number" className="border p-2 rounded text-black text-xs font-bold"
                    value={manualForm.purchase_price}
                    onChange={e => setManualForm({ ...manualForm, purchase_price: e.target.value })}   onWheel={e => e.target.blur()} />
                </div>

                {/* Sale Price */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-green-600 uppercase mb-1">Sale Price (MRP) ₹</label>
                  <input type="number" className="border p-2 rounded text-black text-xs font-bold"
                    value={manualForm.sale_price}
                    onChange={e => setManualForm({ ...manualForm, sale_price: e.target.value })}   onWheel={e => e.target.blur()} />
                </div>
                 {/* Qty */}
<div className="flex flex-col">
  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Qty</label>
  <input type="number" className="border p-2 rounded text-black text-xs font-bold text-center"
    value={manualForm.qty || 1}
    onChange={e => setManualForm({ ...manualForm, qty: e.target.value })}   onWheel={e => e.target.blur()} />
</div>
                {/* Frame / Sunglasses specific */}
                {(manualForm.product_type === 'Frame' || manualForm.product_type === 'Sunglasses') && (
                  <>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Material</label>
                      <input className="border p-2 rounded text-black text-xs"
                        value={manualForm.material}
                        onChange={e => setManualForm({ ...manualForm, material: e.target.value })} />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Shape</label>
                      <input className="border p-2 rounded text-black text-xs"
                        value={manualForm.shape}
                        onChange={e => setManualForm({ ...manualForm, shape: e.target.value })} />
                    </div>
                  </>
                )}

                {/* Lens specific */}
                {manualForm.product_type === 'Lens' && (
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-black uppercase mb-1">Lens Type</label>
                    <input className="border p-2 rounded text-black text-xs"
                      value={manualForm.lens_type}
                      onChange={e => setManualForm({ ...manualForm, lens_type: e.target.value })} />
                  </div>
                )}

                {/* Solutions specific */}
                {manualForm.product_type === 'Solutions' && (
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Volume (ml)</label>
                    <input className="border p-2 rounded text-black text-xs"
                      value={manualForm.volume}
                      onChange={e => setManualForm({ ...manualForm, volume: e.target.value })} />
                  </div>
                )}

                {/* Technical Notes */}
                <div className="md:col-span-3 flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Technical Notes</label>
                  <textarea className="border p-2 rounded text-black text-xs" rows="2"
                    value={manualForm.product_notes}
                    onChange={e => setManualForm({ ...manualForm, product_notes: e.target.value })} />
                </div>

              </div>

              {/* Footer Buttons */}
              <div className="p-3 bg-slate-50 flex justify-end gap-2 border-t sticky bottom-0">
                <button type="button" onClick={closeModal}
                  className="px-5 py-1.5 rounded text-xs font-bold text-slate-600 hover:bg-slate-200 transition">
                  Cancel
                </button>
                <button type="submit"
                  className="bg-blue-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-blue-700 transition">
                  Save & Add to Bill
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}