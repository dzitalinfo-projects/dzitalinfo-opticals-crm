import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function AccountMaster() {
  const [accounts, setAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ account_type: 'accounts' }); 

  const fetchAccounts = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_accounts`);
      setAccounts(Array.isArray(res.data) ? res.data : []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAccounts(); }, []);

  const filtered = accounts.filter(a => 
    (a.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || 
    (a.mobile || '').includes(searchTerm) ||
    (a.account_type || '').includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Accounts");
    XLSX.writeFile(wb, "Account_Master.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF('landscape');
    doc.text("Account Master Report", 14, 15);
    const tableColumn = ["Type", "Name", "Mobile", "GSTIN", "Address"];
    const tableRows = filtered.map(a => [
      a.account_type.toUpperCase(),
      a.name, 
      a.mobile, 
      a.gst_number || '-', 
      a.address || '-'
    ]);
    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] }
    });
    doc.save("Account_Master.pdf");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await axios.post(`${API_BASE_URL}api?action=save_account`, formData);
    if (res.data.status === 'success') {
      setShowModal(false);
      setFormData({ account_type: 'accounts' });
      fetchAccounts();
    } else { alert(res.data.message); }
  };

  const handleFocus = (e) => e.target.select();
const handleImport = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async (evt) => {
    const data = new Uint8Array(evt.target.result);
    const workbook = XLSX.read(data, { type: "array" });

    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    // FORCE HEADER (NO DEPENDENCY ON EXCEL NAMES)
  const rawData = XLSX.utils.sheet_to_json(sheet, { defval: "" });

const jsonData = rawData.map(row => ({
  account_type: row.account_type || row.AccountType || "accounts",
  name: row.name || row.Name || "",
  mobile: row.mobile || row.Mobile || row["Mobile Number"] || "",
  email: row.email || row.Email || "",
  date_of_birth: row.date_of_birth || row.DOB || row["Date of Birth"] || "",
  gst_number: row.gst_number || row.GST || "",
  address: row.address || row.Address || ""
}));

console.log(jsonData);

    const res = await axios.post(
      `${API_BASE_URL}api?action=import_accounts`,
      jsonData,
      {
        headers: { "Content-Type": "application/json" }
      }
    );

    alert(JSON.stringify(res.data));
    fetchAccounts();
  };

  reader.readAsArrayBuffer(file);
};
const downloadSample = () => {
  const ws = XLSX.utils.json_to_sheet([
    {
      id: "",
      account_type: "",
      name: "",
      mobile: "",
      email: "",
      date_of_birth: "",
      gst_number: "",
      address: "",
      created_at: "",
      age: "",
    },
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sample");
  XLSX.writeFile(wb, "account_sample.xlsx");
};
  return (
    <div className="w-full bg-white rounded shadow-sm border-t-4 border-indigo-600 min-h-screen">
      <div className="flex flex-wrap items-center justify-between p-2 border-b bg-slate-50 gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-md font-bold text-slate-800 uppercase tracking-tighter">Account Master</h2>
          <input 
            type="text" 
            placeholder="Search name, mobile or type..." 
            className="border px-3 py-1 rounded text-xs w-64 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchAccounts} className="bg-slate-200 p-1.5 rounded hover:bg-slate-300 text-xs">🔄</button>
          <label className="bg-blue-700 text-white px-3 py-1.5 rounded text-[10px] font-bold cursor-pointer">
  ⬆️ Import
  <input type="file" hidden accept=".xlsx, .xls, .csv" onChange={handleImport} />
</label>
{/* After the Import label, add: */}
<button 
  onClick={downloadSample} 
  className="bg-purple-700 text-white px-3 py-1.5 rounded text-[10px] font-bold hover:bg-purple-800 shadow-sm uppercase"
>
 ⬇️  Sample Excel
</button>
          <button onClick={exportToExcel} className="bg-green-700 text-white px-3 py-1.5 rounded text-[10px] font-bold hover:bg-green-800 shadow-sm uppercase">Excel</button>
          <button onClick={exportToPDF} className="bg-red-700 text-white px-3 py-1.5 rounded text-[10px] font-bold hover:bg-red-800 shadow-sm uppercase">PDF</button>
          <button 
            onClick={() => { setFormData({ account_type: 'accounts' }); setShowModal(true); }} 
            className="bg-indigo-600 text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-indigo-700 shadow-md uppercase"
          >
            + Add Account
          </button>
        </div>
      </div>

      <div className="p-1 overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-tight">
            <tr>
              <th className="p-2 w-24">Type</th>
              <th className="p-2">Full Name</th>
              <th className="p-2">Mobile</th>
              <th className="p-2">Address</th>
              <th className="p-2">GSTIN</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? filtered.map(a => (
              <tr key={a.id} className="border-b hover:bg-indigo-50/30 transition">
                <td className="p-2">
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${a.account_type === 'doctors' ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}>
                    {a.account_type}
                  </span>
                </td>
                <td className="p-2 font-bold text-slate-800 uppercase">{a.name}</td>
                <td className="p-2 font-bold text-indigo-700">{a.mobile}</td>
                <td className="p-2 text-slate-500 max-w-[200px] truncate">{a.address || '-'}</td>
                <td className="p-2 uppercase text-slate-500">{a.gst_number || '-'}</td>
                <td className="p-2 flex justify-center gap-3">
                  <button onClick={() => { setFormData(a); setShowModal(true); }} className="text-blue-600 font-bold hover:underline">Edit</button>
                  <button onClick={async () => { if(window.confirm("Delete?")) { await axios.get(`${API_BASE_URL}api?action=delete_account&id=${a.id}`); fetchAccounts(); } }} className="text-red-600 font-bold hover:underline">Delete</button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan="6" className="p-10 text-center text-slate-400 italic">No records found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4 text-left">
          <form onSubmit={handleSave} className="bg-white rounded-lg w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="p-3 border-b flex justify-between items-center bg-white">
              <h3 className="font-black text-slate-800 text-sm uppercase">Account Specification</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Account Type</label>
                <select 
                  className="border p-2 rounded text-xs font-bold bg-slate-50 outline-none"
                  value={formData.account_type || 'accounts'}
                  onChange={e => setFormData({...formData, account_type: e.target.value})}
                >
                  <option value="accounts">ACCOUNTS (Supplier/Client)</option>
                  <option value="doctors">DOCTORS (Ref. Doctors)</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name</label>
                <input required className="border p-2 rounded text-xs font-bold uppercase outline-none focus:border-indigo-500" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} onFocus={handleFocus} />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Mobile Number</label>
                <input required className="border p-2 rounded text-xs font-bold outline-none focus:border-indigo-500" value={formData.mobile || ''} onChange={e => setFormData({...formData, mobile: e.target.value})} onFocus={handleFocus} />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Email</label>
                <input className="border p-2 rounded text-xs outline-none focus:border-indigo-500" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} onFocus={handleFocus} />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Date of Birth</label>
                <input type="date" className="border p-2 rounded text-xs outline-none focus:border-indigo-500" value={formData.date_of_birth || ''} onChange={e => setFormData({...formData, date_of_birth: e.target.value})} />
              </div>
              <div className="flex flex-col md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">GST Number (Optional)</label>
                <input className="border p-2 rounded text-xs uppercase outline-none focus:border-indigo-500" value={formData.gst_number || ''} onChange={e => setFormData({...formData, gst_number: e.target.value})} onFocus={handleFocus} />
              </div>
              {/* ADDRESS FIELD ADDED BELOW */}
              <div className="flex flex-col md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Full Address</label>
                <textarea 
                  rows="2" 
                  className="border p-2 rounded text-xs outline-none focus:border-indigo-500" 
                  value={formData.address || ''} 
                  onChange={e => setFormData({...formData, address: e.target.value})} 
                  onFocus={handleFocus}
                  placeholder="Enter shop or clinic address..."
                ></textarea>
              </div>
            </div>

            <div className="p-3 bg-slate-50 flex justify-end gap-2 border-t">
              <button type="button" onClick={() => setShowModal(false)} className="px-5 py-1.5 rounded text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="bg-indigo-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-indigo-700 transition-all">Save Account</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}