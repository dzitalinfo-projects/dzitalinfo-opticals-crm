import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config'; // Import the dynamic URL

export default function PurchasePage() {
  const { id } = useParams(); // Get ID from URL /purchase-entry/:id
  const navigate = useNavigate();

  // 1. Header State
  const [header, setHeader] = useState({
    supplier_name: '',
    bill_number: '',
    transaction_date: new Date().toISOString().split('T')[0],
    tax_rule: 'Include'
  });

  // 2. Items Table State
  const [items, setItems] = useState([
    { product_type: 'Frame', product_code: '', brand: '', purchase_price: 0, sale_price: 0, qty: 1 }
  ]);

  // 3. Load data automatically if an ID exists in the URL
  useEffect(() => {
    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_transaction_details&id=${id}`)
        .then(res => {
          if (res.data.header) {
            setHeader(res.data.header);
            // Map DB 'quantity' column to our local 'qty' state key
            const mappedItems = res.data.items.map(i => ({ 
              ...i, 
              qty: i.quantity 
            }));
            setItems(mappedItems);
          }
        })
        .catch(err => {
          console.error("Failed to fetch purchase details:", err);
          alert("Error loading data");
        });
    }
  }, [id]);

  const addRow = () => {
    setItems([...items, { product_type: 'Frame', product_code: '', brand: '', purchase_price: 0, sale_price: 0, qty: 1 }]);
  };

  const removeRow = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleSave = async () => {
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_purchase`, {
        header: { ...header, id: id }, // Pass the ID from the URL if editing
        items: items
      });

      alert(res.data.message);

      if (res.data.status === 'success') {
        // Redirect back to the report after saving
        navigate('/purchase-report');
      }
    } catch (err) {
      alert("Network Error: Could not save transaction");
    }
  };

  // Calculate Total Bill dynamically
  const totalBill = items.reduce((acc, curr) => {
    return acc + (Number(curr.purchase_price || 0) * Number(curr.qty || 0));
  }, 0);

  return (
    <div className="bg-gray-50 p-6 rounded-lg min-h-screen">
      {/* Header Section */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-t-4 border-blue-600">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-slate-800">
            {id ? `Edit Purchase: ${header.bill_number}` : 'New Purchase Entry'}
          </h2>
          {id && (
            <button 
              onClick={() => navigate('/purchase-report')} 
              className="text-red-500 font-bold hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase">Supplier Name</label>
            <input 
              className="w-full border p-2 rounded mt-1" 
              value={header.supplier_name} 
              onChange={e => setHeader({...header, supplier_name: e.target.value})} 
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase">Bill Number</label>
            <input 
              className="w-full border p-2 rounded mt-1" 
              value={header.bill_number} 
              onChange={e => setHeader({...header, bill_number: e.target.value})} 
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase">Date</label>
            <input 
              type="date" 
              className="w-full border p-2 rounded mt-1" 
              value={header.transaction_date} 
              onChange={e => setHeader({...header, transaction_date: e.target.value})} 
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase">Tax Rule</label>
            <select 
              className="w-full border p-2 rounded mt-1" 
              value={header.tax_rule} 
              onChange={e => setHeader({...header, tax_rule: e.target.value})}
            >
               <option value="Include">Include</option>
               <option value="Exclude">Exclude</option>
               <option value="Not Applicable">Not Applicable</option>
            </select>
          </div>
        </div>
      </div>

      {/* Items Table Section */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-700 text-white text-sm">
              <tr>
                <th className="p-3">Product Type</th>
                <th className="p-3">Code</th>
                <th className="p-3">Brand</th>
                <th className="p-3 text-right">Purchase ₹</th>
                <th className="p-3 text-right">Retail ₹</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-b hover:bg-slate-50 transition">
                  <td className="p-2">
                    <select 
                      className="border p-1 rounded w-full" 
                      value={item.product_type} 
                      onChange={e => updateItem(index, 'product_type', e.target.value)}
                    >
                      <option>Frame</option>
                      <option>Lens</option>
                      <option>Sun Glass</option>
                      <option>Solutions</option>
                    </select>
                  </td>
                  <td className="p-2">
                    <input 
                      className="border p-1 w-full" 
                      value={item.product_code || ''} 
                      onChange={e => updateItem(index, 'product_code', e.target.value)} 
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      className="border p-1 w-full" 
                      value={item.brand || ''} 
                      onChange={e => updateItem(index, 'brand', e.target.value)} 
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="number" 
                      className="border p-1 w-full text-right" 
                      value={item.purchase_price} 
                      onChange={e => updateItem(index, 'purchase_price', e.target.value)} 
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="number" 
                      className="border p-1 w-full text-right" 
                      value={item.sale_price} 
                      onChange={e => updateItem(index, 'sale_price', e.target.value)} 
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="number" 
                      className="border p-1 w-full text-center" 
                      value={item.qty} 
                      onChange={e => updateItem(index, 'qty', e.target.value)} 
                    />
                  </td>
                  <td className="p-2 text-center">
                    <button 
                      onClick={() => removeRow(index)} 
                      className="text-red-400 hover:text-red-600 text-lg"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Footer with Totals */}
        <div className="p-4 bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <button 
            onClick={addRow} 
            className="bg-slate-800 text-white px-6 py-2 rounded-lg text-sm font-bold shadow hover:bg-slate-900 transition"
          >
            + Add Row
          </button>
          
          <div className="flex flex-col md:flex-row gap-6 items-center">
             <div className="text-right">
               <span className="text-gray-500 text-sm font-bold uppercase">Total Bill</span>
               <p className="font-black text-2xl text-blue-700">₹{totalBill.toFixed(2)}</p>
             </div>
             
             <button 
              onClick={handleSave} 
              className="bg-green-600 text-white px-10 py-3 rounded-xl font-bold shadow-lg hover:bg-green-700 transform active:scale-95 transition"
             >
               {id ? 'UPDATE TRANSACTION' : 'SAVE TRANSACTION'}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}