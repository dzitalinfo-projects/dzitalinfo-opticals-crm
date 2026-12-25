import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config'; // Import the dynamic URL

export default function OrderPanel() {
  const { id } = useParams(); // Get ID from URL /order-panel/:id
  const navigate = useNavigate();

  // 1. Unified State for Header
  const [header, setHeader] = useState({ 
    customer_name: '', 
    mobile: '', 
    date: new Date().toISOString().split('T')[0] 
  });
  
  // 2. State for Multiple Items
  const [items, setItems] = useState([
    { product_type: '', product_code: '', brand: '', purchase_price: 0, sale_price: 0, qty: 1 }
  ]);
  
  const [inventory, setInventory] = useState([]);

  // 3. Load Inventory for Dropdowns
  useEffect(() => {
    const loadInventory = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products`);
        setInventory(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Inventory Load Failed:", err);
        setInventory([]);
      }
    };
    loadInventory();
  }, []);

  // 4. Load Existing Sale Data if ID exists in URL
  useEffect(() => {
    if (id) {
      const loadSaleDetails = async () => {
        try {
          const res = await axios.get(`${API_BASE_URL}api?action=get_sale_details&id=${id}`);
          const { header: h, items: i } = res.data;
          
          setHeader({
            customer_name: h.supplier_name,
            mobile: h.bill_number,
            date: h.transaction_date
          });

          // Map negative quantity from DB back to positive for UI display
          const mappedItems = i.map(item => ({
            ...item,
            qty: Math.abs(item.quantity)
          }));
          setItems(mappedItems);
        } catch (err) {
          console.error("Failed to load sale details:", err);
        }
      };
      loadSaleDetails();
    }
  }, [id]);

  // 5. Update Row when Product is Selected
  const updateRow = (index, code) => {
    const product = inventory.find(p => p.product_code === code);
    
    if (product) {
      const newItems = [...items];
      newItems[index] = { 
        ...newItems[index], 
        product_code: code, 
        product_type: product.product_type,
        brand: product.brand,
        purchase_price: product.purchase_price,
        sale_price: product.sale_price 
      };
      setItems(newItems);
    }
  };

  // 6. Save or Update Order
  const handleSave = async () => {
    const total = items.reduce((sum, i) => sum + (Number(i.sale_price || 0) * Number(i.qty || 0)), 0);
    
    try {
      // Logic handles both Insert and Update based on ID from URL
      const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, { 
        header: { ...header, id: id, total_amount: total }, 
        items 
      });
      
      alert(res.data.message);
      
      if (res.data.status === 'success') {
        // Redirect back to the report after successful save/update
        navigate('/sales-report');
      }
    } catch (err) {
      alert("Failed to save order. Check connection.");
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-green-500">
      <div className="flex justify-between items-center mb-6 text-left">
        <h2 className="text-2xl font-bold text-gray-800">
          {id ? `Edit Sale Order: #00${id}` : 'Create New Order (Sales)'}
        </h2>
        {id && (
          <button 
            onClick={() => navigate('/sales-report')} 
            className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg font-bold hover:bg-gray-200 transition"
          >
            Cancel Edit
          </button>
        )}
      </div>
      
      {/* Customer Header Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 bg-green-50 p-4 rounded-lg text-left">
        <div className="flex flex-col">
          <label className="text-xs font-bold text-green-700 uppercase mb-1 px-1">Customer Name</label>
          <input className="border p-2 rounded" placeholder="Enter Name" value={header.customer_name} onChange={e => setHeader({...header, customer_name: e.target.value})} />
        </div>
        <div className="flex flex-col">
          <label className="text-xs font-bold text-green-700 uppercase mb-1 px-1">Mobile No</label>
          <input className="border p-2 rounded" placeholder="Enter Mobile" value={header.mobile} onChange={e => setHeader({...header, mobile: e.target.value})} />
        </div>
        <div className="flex flex-col">
          <label className="text-xs font-bold text-green-700 uppercase mb-1 px-1">Date</label>
          <input type="date" className="border p-2 rounded" value={header.date} onChange={e => setHeader({...header, date: e.target.value})} />
        </div>
      </div>

      {/* Items Table */}
      <div className="overflow-x-auto rounded-lg border shadow-sm">
        <table className="w-full border-collapse">
          <thead className="bg-gray-800 text-white">
            <tr>
              <th className="p-3 text-left">Product Code</th>
              <th className="p-3 text-left">Brand</th>
              <th className="p-3 text-right">Price</th>
              <th className="p-3 text-center">Qty</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b hover:bg-slate-50 transition">
                <td className="p-2">
                  <select 
                    className="w-full border p-2 rounded bg-white" 
                    value={item.product_code}
                    onChange={e => updateRow(index, e.target.value)}
                  >
                    <option value="">-- Select Product --</option>
                    {inventory?.map(p => (
                      <option key={p.product_code} value={p.product_code}>
                        {p.product_code} ({p.brand})
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2 text-gray-500 font-medium text-left">{item.brand}</td>
                <td className="p-2">
                  <input 
                    className="w-full border p-2 text-right rounded" 
                    type="number" 
                    value={item.sale_price} 
                    onChange={e => {
                      const n = [...items]; n[index].sale_price = e.target.value; setItems(n);
                    }} 
                  />
                </td>
                <td className="p-2">
                  <input 
                    className="w-full border p-2 text-center rounded" 
                    type="number" 
                    value={item.qty} 
                    onChange={e => {
                      const n = [...items]; n[index].qty = e.target.value; setItems(n);
                    }} 
                  />
                </td>
                <td className="p-2 text-right font-bold text-slate-700">
                  ₹{(Number(item.sale_price || 0) * Number(item.qty || 0)).toFixed(2)}
                </td>
                <td className="p-2 text-center">
                  <button 
                    onClick={() => setItems(items.filter((_, i) => i !== index))}
                    className="text-red-400 hover:text-red-600 font-bold"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer / Summary */}
      <div className="flex justify-between items-center bg-gray-50 p-4 rounded mt-6 border">
        <button 
          onClick={() => setItems([...items, { product_type: '', product_code: '', brand: '', purchase_price: 0, sale_price: 0, qty: 1 }])} 
          className="bg-slate-700 text-white px-6 py-2 rounded-lg hover:bg-slate-800 font-semibold"
        >
          + Add New Item
        </button>
        <div className="text-right">
          <p className="text-2xl font-black text-green-700">
            Grand Total: ₹{items.reduce((sum, i) => sum + (Number(i.sale_price || 0) * Number(i.qty || 0)), 0).toFixed(2)}
          </p>
          <button 
            onClick={handleSave} 
            className="mt-4 bg-green-600 text-white px-12 py-3 rounded-xl font-black shadow-lg hover:bg-green-700 transform transition active:scale-95"
          >
            {id ? 'UPDATE ORDER' : 'COMPLETE SALE'}
          </button>
        </div>
      </div>
    </div>
  );
}