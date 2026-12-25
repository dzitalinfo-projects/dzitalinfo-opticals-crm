import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function CompanySettings() {
  const [company, setCompany] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    proprietor_name: '',
    mobile: '',
    email: '',
    gstin: '',
    city: '',
    address: '',
    photo: '',
    gst_enabled: 1
  });
  const [previewImg, setPreviewImg] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  useEffect(() => { fetchCompany(); }, []);

  const fetchCompany = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}api?action=get_company`);
      if (res.data && res.data.id) {
        setCompany(res.data);
      } else {
        setCompany(null);
      }
    } catch (err) { console.error(err); }
  };

  // Always opens a fresh blank form (Add)
  const openAddModal = () => {
    setFormData({ company_name: '', proprietor_name: '', mobile: '', email: '', gstin: '', city: '', address: '', photo: '', gst_enabled: 1 });
    setPreviewImg(null);
    setShowModal(true);
  };

  // Opens with existing data (Edit — called from table row)
  const openEditModal = (data) => {
    setFormData(data);
    setPreviewImg(
        data.photo
            ? (data.photo.startsWith('data:') ? data.photo : `${API_BASE_URL}${data.photo}`)
            : null
    );
    setShowModal(true);
};

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFocus = (e) => e.target.select();

  const toggleGst = () => {
    setFormData(prev => ({ ...prev, gst_enabled: Number(prev.gst_enabled) ? 0 : 1 }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setPreviewImg(evt.target.result);
      setFormData(prev => ({ ...prev, photo: evt.target.result }));
    };
    reader.readAsDataURL(file);
  };

const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
        const payload = {
            ...formData,
            existing_photo: company?.photo || ''  // send current path so PHP can keep it if no new image
        };
        const res = await axios.post(`${API_BASE_URL}api?action=save_company`, payload);
        if (res.data.status === 'success') {
            setShowModal(false);
            fetchCompany();
        } else {
            alert(res.data.message || 'Save failed');
        }
    } catch (err) {
        alert('Error saving company details');
    }
    setLoading(false);
};

  const handleDelete = async () => {
    if (!window.confirm('Delete company details?')) return;
    await axios.get(`${API_BASE_URL}api?action=delete_company`);
    setCompany(null);
  };

  return (
    <div className="w-full bg-white rounded shadow-sm border-t-4 border-indigo-600 min-h-screen">

      {/* ── Header Bar ── */}
      <div className="flex flex-wrap items-center justify-between p-2 border-b bg-slate-50 gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-md font-bold text-slate-800 uppercase tracking-tighter">Company Master</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchCompany} className="bg-slate-200 p-1.5 rounded hover:bg-slate-300 text-xs">🔄</button>
          {/* Always shows "+ Add Company" */}
          <button
            onClick={openAddModal}
            className="bg-indigo-600 text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-indigo-700 shadow-md uppercase"
          >
            + Add Company
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="p-1 overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-800 text-white uppercase tracking-tight">
            <tr>
              <th className="p-2 w-12">#</th>
              <th className="p-2 w-16">Logo</th>
              <th className="p-2">Company Name</th>
              <th className="p-2">Proprietor</th>
              <th className="p-2">Mobile</th>
              <th className="p-2">City</th>
              <th className="p-2">GSTIN</th>
              <th className="p-2">GST Status</th>
              <th className="p-2">Address</th>
              <th className="p-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {company ? (
              <tr className="border-b hover:bg-indigo-50/30 transition">
                <td className="p-2 text-slate-400 font-bold">{company.id}</td>
                <td className="p-2">
                  {company.photo ? (
    <img
        src={
            company.photo.startsWith('data:')
                ? company.photo
                : `${API_BASE_URL}${company.photo}`
        }
        alt="logo"
        className="w-10 h-10 rounded-lg object-cover border shadow-sm"
    />
) : (
    <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-lg">🏪</div>
)}

                </td>
                <td className="p-2 font-black text-slate-800 uppercase">{company.company_name}</td>
                <td className="p-2 font-bold text-slate-700 uppercase">{company.proprietor_name}</td>
                <td className="p-2 font-bold text-indigo-700">{company.mobile}</td>
                <td className="p-2 text-slate-500 uppercase">{company.city || '-'}</td>
                <td className="p-2 uppercase text-slate-500">{company.gstin || '-'}</td>

                <td className="p-2">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${Number(company.gst_enabled) ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'}`}>
                    {Number(company.gst_enabled) ? 'ON' : 'OFF'}
                  </span>
                </td>
                
                <td className="p-2 text-slate-500 max-w-[200px] truncate">{company.address || '-'}</td>
                <td className="p-2">
                  <div className="flex justify-center gap-3">
                    <button onClick={() => openEditModal(company)} className="text-blue-600 font-bold hover:underline">Edit</button>
                    <button onClick={handleDelete} className="text-red-600 font-bold hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ) : (
              <tr>
                <td colSpan="9" className="p-10 text-center text-slate-400 italic">
                  No company details found. Click <span className="font-bold text-indigo-600">+ Add Company</span> to configure.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4 text-left">
          <form onSubmit={handleSave} className="bg-white rounded-lg w-full max-w-xl shadow-2xl overflow-hidden">

            <div className="p-3 border-b flex justify-between items-center bg-white">
              <h3 className="font-black text-slate-800 text-sm uppercase">
                {formData.id ? 'Edit Company' : 'Add Company'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">

              {/* Logo Upload */}
              <div className="md:col-span-2 flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-xl border-2 border-dashed border-indigo-300 flex items-center justify-center bg-indigo-50 cursor-pointer overflow-hidden hover:border-indigo-500 transition flex-shrink-0"
                  onClick={() => fileRef.current.click()}
                  title="Click to upload logo"
                >
                 {previewImg ? (
    <img
        src={
            previewImg.startsWith('data:')
                ? previewImg
                : `${API_BASE_URL}${previewImg}`
        }
        alt="Logo"
        className="w-full h-full object-cover"
    />
) : (
    <div className="text-center">
        <div className="text-2xl">🏪</div>
        <div className="text-[8px] text-indigo-400 font-bold">Logo</div>
    </div>
)}
                </div>
                <input ref={fileRef} type="file" hidden accept="image/*" onChange={handlePhotoChange} />
                <div>
                  <p className="text-[10px] font-bold text-slate-600 uppercase">Company Logo</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Click box to upload. JPG / PNG</p>
                  {previewImg && (
                    <button type="button"
                      onClick={() => { setPreviewImg(null); setFormData(p => ({ ...p, photo: '' })); }}
                      className="text-[9px] text-red-500 mt-1 hover:underline">
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>

              {/* Company Name */}
              <div className="flex flex-col md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Company / Shop Name *</label>
                <input
                  required name="company_name" value={formData.company_name}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="e.g. Vision Care Opticals"
                  className="border p-2 rounded text-xs font-bold uppercase outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              {/* Proprietor */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Proprietor Name *</label>
                <input
                  required name="proprietor_name" value={formData.proprietor_name}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="Owner full name"
                  className="border p-2 rounded text-xs font-semibold uppercase outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              {/* Mobile */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Mobile Number *</label>
                <input
                  required name="mobile" value={formData.mobile}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="10-digit mobile" maxLength={15}
                  className="border p-2 rounded text-xs font-semibold outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              {/* Email */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Email</label>
                <input
                  type="email" name="email" value={formData.email}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="company@email.com"
                  className="border p-2 rounded text-xs outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              {/* City */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">City</label>
                <input
                  name="city" value={formData.city}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="City name"
                  className="border p-2 rounded text-xs uppercase outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              {/* GSTIN */}
              <div className="flex flex-col md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">GSTIN (Optional)</label>
                  <button
                    type="button"
                    onClick={toggleGst}
                    className={`text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide transition-all ${
                      Number(formData.gst_enabled)
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                    }`}
                  >
                    {Number(formData.gst_enabled) ? '✓ GST Shown on Bills' : '✕ GST Hidden'}
                  </button>
                </div>
                <input
                  name="gstin" value={formData.gstin}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="22AAAAA0000A1Z5" maxLength={15}
                  disabled={!Number(formData.gst_enabled)}
                  className={`border p-2 rounded text-xs uppercase font-semibold outline-none focus:border-indigo-500 ${
                    Number(formData.gst_enabled) ? 'bg-slate-50' : 'bg-slate-100 text-slate-400'
                  }`}
                />
              </div>

              {/* Address */}
              <div className="flex flex-col md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Full Address</label>
                <textarea
                  name="address" rows="2" value={formData.address}
                  onChange={handleChange} onFocus={handleFocus}
                  placeholder="Shop No., Street, Locality, City, Pincode..."
                  className="border p-2 rounded text-xs outline-none focus:border-indigo-500 bg-slate-50 resize-none"
                ></textarea>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 flex justify-end gap-2 border-t">
              <button type="button" onClick={() => setShowModal(false)}
                className="px-5 py-1.5 rounded text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" disabled={loading}
                className="bg-indigo-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-indigo-700 transition-all disabled:opacity-60">
                {loading ? 'Saving...' : 'Save Company'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}