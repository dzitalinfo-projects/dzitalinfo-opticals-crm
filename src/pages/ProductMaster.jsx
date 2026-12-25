import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function ProductMaster() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ product_type: 'Frame' });

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_products`);
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch Error:", err);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  const filteredProducts = products.filter(p => 
    (p.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (p.product_code?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (p.brand?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (p.product_type?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredProducts);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Product Inventory");
    XLSX.writeFile(wb, `Products_${new Date().toLocaleDateString()}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF('landscape');
    doc.text("PRODUCT MASTER REPORT", 14, 15);
    autoTable(doc, {
      head: [["Type", "Display Name", "Code", "Brand", "Model", "Color/Size"]],
      body: filteredProducts.map(p => [p.product_type, p.name, p.product_code, p.brand, p.model_name, `${p.color}/${p.size}`]),
      startY: 25,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 8 }
    });
    doc.save(`Product_Master.pdf`);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE_URL}api?action=save_product`, formData);
    setShowModal(false);
    setFormData({ product_type: 'Frame' });
    fetchProducts();
  };

  const deleteProduct = async (id) => {
    if (window.confirm("Delete this product?")) {
      await axios.get(`${API_BASE_URL}api?action=delete_product&id=${id}`);
      fetchProducts();
    }
  };

  const openEdit = (p) => {
    setFormData(p);
    setShowModal(true);
  };
const handleImport = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async (evt) => {
    const data = new Uint8Array(evt.target.result);
    const workbook = XLSX.read(data, { type: "array" });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    const rawData = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    // MAP EXCEL → DB FIELDS
    const jsonData = rawData.map(row => ({
      product_type: row.product_type || row.Type || "Frame",
      name: row.name || row.Name || "",
      product_code: row.product_code || row.Code || "",
      brand: row.brand || row.Brand || "",
      model_name: row.model_name || row.Model || "",
      color: row.color || row.Color || "",
      size: row.size || row.Size || "",
      material: row.material || row.Material || "",
      shape: row.shape || row.Shape || "",
      lens_type: row.lens_type || "",
      volume: row.volume || "",
      product_notes: row.product_notes || ""
    }));

    console.log("IMPORT DATA:", jsonData);

    const res = await axios.post(
      `${API_BASE_URL}api?action=import_products`,
      jsonData,
      { headers: { "Content-Type": "application/json" } }
    );

    alert(`Inserted: ${res.data.inserted}`);
    fetchProducts();
  };

  reader.readAsArrayBuffer(file);
};
const downloadSample = () => {
  const ws = XLSX.utils.json_to_sheet([
    {
      product_type: "",
      name: "",
      product_code: "",
      brand: "",
      model_name: "",
      color: "",
      size: "",
      material: "",
      shape: "",
      lens_type: "",
      volume: "",
      product_notes: "",
    },
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sample");
  XLSX.writeFile(wb, "product_sample.xlsx");
};
  return (
    <div className="w-full bg-white rounded shadow-sm border-t-4 border-blue-600">
      {/* Search & Controls Row */}
      <div className="flex flex-wrap items-center justify-between p-2 border-b bg-slate-50 gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-md font-bold text-slate-800 whitespace-nowrap">PRODUCT MASTER</h2>
          <input 
            type="text" 
            placeholder="Search Type, Name, SKU..." 
            className="border px-3 py-1 rounded text-xs w-64 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchProducts} title="Refresh" className="bg-slate-200 p-1.5 rounded hover:bg-slate-300 transition text-slate-700 text-xs">
            🔄
          </button>
          <label className="bg-blue-700 text-white px-3 py-1 rounded text-[10px] font-bold cursor-pointer">
  ⬆️ IMPORT
  <input type="file" hidden accept=".xlsx, .xls, .csv" onChange={handleImport} />
</label>
{/* ADD THIS */}
<button
  onClick={downloadSample}
  className="bg-purple-700 text-white px-3 py-1 rounded text-[10px] font-bold hover:bg-purple-800"
>
  ⬇️ SAMPLE EXCEL
</button>
          <button onClick={exportToExcel} className="bg-green-700 text-white px-3 py-1 rounded text-[10px] font-bold hover:bg-green-800">
            EXCEL
          </button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-3 py-1 rounded text-[10px] font-bold hover:bg-red-800">
            PDF
          </button>
          <button 
            onClick={() => { setFormData({ product_type: 'Frame' }); setShowModal(true); }} 
            className="bg-blue-600 text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-blue-700 shadow-md ml-1"
          >
            + ADD PRODUCT
          </button>
        </div>
      </div>

      {/* Compact Table */}
      <div className="p-1 overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-tight">
            <tr>
              <th className="p-2 w-24">Type</th>
              <th className="p-2">Display Name</th>
              <th className="p-2">Code</th>
              <th className="p-2">Brand / Model</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length > 0 ? filteredProducts.map(p => (
              <tr key={p.id} className="border-b hover:bg-blue-50/50 transition">
                <td className="p-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-[3px] font-bold text-[9px] uppercase border border-blue-200">
                    {p.product_type}
                  </span>
                </td>
                <td className="p-2 font-bold text-slate-800 uppercase">{p.name || 'N/A'}</td>
                <td className="p-2 font-mono text-blue-700 font-bold">{p.product_code}</td>
                <td className="p-2 text-slate-600 uppercase">{p.brand} {p.model_name ? `(${p.model_name})` : ''}</td>
                <td className="p-2 flex justify-center gap-3">
                  <button onClick={() => openEdit(p)} className="text-blue-600 font-bold hover:underline">Edit</button>
                  <button onClick={() => deleteProduct(p.id)} className="text-red-600 font-bold hover:underline">Delete</button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan="5" className="p-6 text-center text-slate-400 italic">No products matched.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Entry Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[60] p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-3 border-b flex justify-between items-center sticky top-0 bg-white">
              <h3 className="font-black text-slate-800 text-sm">PRODUCT ENTRY</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 text-xl font-bold hover:text-slate-600">&times;</button>
            </div>
            
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Type First */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Product Category</label>
                <select className="border p-2 rounded text-xs bg-slate-50 font-bold" value={formData.product_type} onChange={e => setFormData({...formData, product_type: e.target.value})}>
                  <option value="Frame">Frame</option>
                  <option value="Lens">Lens</option>
                  <option value="Contact Lens">Contact Lens</option>
                  <option value="Sunglasses">Sunglasses</option>
                  <option value="Solutions">Solutions</option>
                </select>
              </div>

              {/* Display Name Second */}
              <div className="md:col-span-2 flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Display Name (Full Title)</label>
                <input required className="border p-2 rounded text-xs font-bold uppercase" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. RAY-BAN AVIATOR GOLD 58" />
              </div>

              <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Product Code</label><input required className="border p-2 rounded text-xs" value={formData.product_code || ''} onChange={e => setFormData({...formData, product_code: e.target.value})} /></div>
              <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Brand</label><input className="border p-2 rounded text-xs" value={formData.brand || ''} onChange={e => setFormData({...formData, brand: e.target.value})} /></div>
              <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Model Name</label><input className="border p-2 rounded text-xs" value={formData.model_name || ''} onChange={e => setFormData({...formData, model_name: e.target.value})} /></div>
              
              <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Color</label><input className="border p-2 rounded text-xs" value={formData.color || ''} onChange={e => setFormData({...formData, color: e.target.value})} /></div>
              <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Size</label><input className="border p-2 rounded text-xs" value={formData.size || ''} onChange={e => setFormData({...formData, size: e.target.value})} /></div>
              
              {/* Category Specific logic */}
              {(formData.product_type === 'Frame' || formData.product_type === 'Sunglasses') && (
                <><div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Material</label><input className="border p-2 rounded text-xs" value={formData.material || ''} onChange={e => setFormData({...formData, material: e.target.value})} /></div>
                <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Shape</label><input className="border p-2 rounded text-xs" value={formData.shape || ''} onChange={e => setFormData({...formData, shape: e.target.value})} /></div></>
              )}
              {formData.product_type === 'Lens' && (
                <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Lens Type</label><input className="border p-2 rounded text-xs" value={formData.lens_type || ''} onChange={e => setFormData({...formData, lens_type: e.target.value})} /></div>
              )}
              {formData.product_type === 'Solutions' && (
                <div className="flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Volume (ml)</label><input className="border p-2 rounded text-xs" value={formData.volume || ''} onChange={e => setFormData({...formData, volume: e.target.value})} /></div>
              )}

              <div className="md:col-span-3 flex flex-col"><label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Technical Notes</label><textarea className="border p-2 rounded text-xs" rows="2" value={formData.product_notes || ''} onChange={e => setFormData({...formData, product_notes: e.target.value})}></textarea></div>
            </div>

            <div className="p-3 bg-slate-50 flex justify-end gap-2 border-t">
              <button type="button" onClick={() => setShowModal(false)} className="px-5 py-1.5 rounded text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="bg-blue-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-blue-700">Save Data</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}