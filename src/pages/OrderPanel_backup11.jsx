import React, { useState, useEffect, useRef, memo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

const MatrixInput = memo(({ val, field, onUpdate }) => (
  <input
    className="w-full h-full p-1 text-center font-bold outline-none focus:bg-yellow-50 text-xs border-r border-b border-slate-300"
    value={val || ''}
    onChange={e => onUpdate(field, e.target.value)}
    placeholder="-"
  />
));

// ── Per-item Lens Prescription Matrix (inside modal) ──
const EMPTY_RX = {
  dv_re_sph: '', dv_re_cyl: '', dv_re_axis: '', dv_re_pd: '', dv_re_va: '',
  dv_le_sph: '', dv_le_cyl: '', dv_le_axis: '', dv_le_pd: '', dv_le_va: '',
  nv_re_sph: '', nv_re_cyl: '', nv_re_axis: '', nv_re_pd: '', nv_re_va: '',
  nv_le_sph: '', nv_le_cyl: '', nv_le_axis: '', nv_le_pd: '', nv_le_va: '',
  add_re_sph: '', add_le_sph: '',
  lens_type_note: ''
};

// Optimized Cell Component to prevent lag
const RxCell = memo(({ field, value, onChange }) => (
  <input
    className="w-full h-8 p-1 text-center font-bold outline-none focus:bg-yellow-50 text-xs border-r border-b border-slate-300 bg-white"
    value={value || ''}
    onChange={e => onChange(field, e.target.value)}
    onFocus={e => e.target.select()}
    placeholder="–"
  />
));

function LensRxMatrix({ rx, onChange }) {
  // Use a stable callback for updates
  const handleCellUpdate = (field, val) => {
    onChange(prev => ({ ...prev, [field]: val }));
  };

  return (
    <div className="md:col-span-3 mt-1">
      <div className="bg-slate-800 text-white text-[10px] font-black p-1.5 text-center uppercase tracking-widest rounded-t">
        Lens Prescription (for this item)
      </div>
      <div className="border border-slate-300 rounded-b overflow-hidden">
        {/* Header and Column labels remain the same as your code */}
        <div className="grid grid-cols-11 bg-slate-100 text-[8px] font-bold text-center uppercase border-b border-slate-300">
           {/* ... (labels) */}
           <div className="p-1 border-r border-slate-300"></div>
           <div className="p-1 border-r border-slate-300 bg-blue-50 text-blue-700">SPH</div>
           <div className="p-1 border-r border-slate-300 bg-blue-50 text-blue-700">CYL</div>
           <div className="p-1 border-r border-slate-300 bg-blue-50 text-blue-700">AXIS</div>
           <div className="p-1 border-r border-slate-300 bg-blue-50 text-blue-700">PD</div>
           <div className="p-1 border-r border-slate-300 bg-blue-50 text-blue-700">VA</div>
           <div className="p-1 border-r border-slate-300 bg-green-50 text-green-700">SPH</div>
           <div className="p-1 border-r border-slate-300 bg-green-50 text-green-700">CYL</div>
           <div className="p-1 border-r border-slate-300 bg-green-50 text-green-700">AXIS</div>
           <div className="p-1 border-r border-slate-300 bg-green-50 text-green-700">PD</div>
           <div className="p-1 bg-green-50 text-green-700">VA</div>
        </div>

        {/* DV Row */}
        <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">DV</div>
          <RxCell field="dv_re_sph" value={rx.dv_re_sph} onChange={handleCellUpdate} />
          <RxCell field="dv_re_cyl" value={rx.dv_re_cyl} onChange={handleCellUpdate} />
          <RxCell field="dv_re_axis" value={rx.dv_re_axis} onChange={handleCellUpdate} />
          <RxCell field="dv_re_pd" value={rx.dv_re_pd} onChange={handleCellUpdate} />
          <RxCell field="dv_re_va" value={rx.dv_re_va} onChange={handleCellUpdate} />
          <RxCell field="dv_le_sph" value={rx.dv_le_sph} onChange={handleCellUpdate} />
          <RxCell field="dv_le_cyl" value={rx.dv_le_cyl} onChange={handleCellUpdate} />
          <RxCell field="dv_le_axis" value={rx.dv_le_axis} onChange={handleCellUpdate} />
          <RxCell field="dv_le_pd" value={rx.dv_le_pd} onChange={handleCellUpdate} />
          <RxCell field="dv_le_va" value={rx.dv_le_va} onChange={handleCellUpdate} />
        </div>

        {/* NV Row */}
        <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">NV</div>
          <RxCell field="nv_re_sph" value={rx.nv_re_sph} onChange={handleCellUpdate} />
          <RxCell field="nv_re_cyl" value={rx.nv_re_cyl} onChange={handleCellUpdate} />
          <RxCell field="nv_re_axis" value={rx.nv_re_axis} onChange={handleCellUpdate} />
          <RxCell field="nv_re_pd" value={rx.nv_re_pd} onChange={handleCellUpdate} />
          <RxCell field="nv_re_va" value={rx.nv_re_va} onChange={handleCellUpdate} />
          <RxCell field="nv_le_sph" value={rx.nv_le_sph} onChange={handleCellUpdate} />
          <RxCell field="nv_le_cyl" value={rx.nv_le_cyl} onChange={handleCellUpdate} />
          <RxCell field="nv_le_axis" value={rx.nv_le_axis} onChange={handleCellUpdate} />
          <RxCell field="nv_le_pd" value={rx.nv_le_pd} onChange={handleCellUpdate} />
          <RxCell field="nv_le_va" value={rx.nv_le_va} onChange={handleCellUpdate} />
        </div>

        {/* ADD Row */}
        <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">ADD</div>
          <div className="col-span-5 grid grid-cols-5">
            <RxCell field="add_re_sph" value={rx.add_re_sph} onChange={handleCellUpdate} />
            <div className="col-span-4 border-r border-b border-slate-300 bg-slate-50"></div>
          </div>
          <div className="col-span-5 grid grid-cols-5">
            <RxCell field="add_le_sph" value={rx.add_le_sph} onChange={handleCellUpdate} />
            <div className="col-span-4 border-b border-slate-300 bg-slate-50"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderPanel() {
  const { id } = useParams();
  const navigate = useNavigate();
// Helper to get next day in YYYY-MM-DD format
const getNextDay = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  date.setDate(date.getDate() + 1);
  return date.toISOString().split('T')[0];
};
  const [header, setHeader] = useState({
    date: new Date().toISOString().split('T')[0],
    delivery_date: '',
    account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', delivery_date: getNextDay(new Date().toISOString().split('T')[0]),date_of_birth: '',age: '',
    refer_id: 0, refer_name: '',
    dv_re_sph: '', dv_re_cyl: '', dv_re_axis: '', dv_re_pd: '', dv_re_va: '',
    dv_le_sph: '', dv_le_cyl: '', dv_le_axis: '', dv_le_pd: '', dv_le_va: '',
    nv_re_sph: '', nv_re_cyl: '', nv_re_axis: '', nv_re_pd: '', nv_re_va: '',
    nv_le_sph: '', nv_le_cyl: '', nv_le_axis: '', nv_le_pd: '', nv_le_va: '',
    add_re_sph: '', add_le_sph: '', lens_type_note: ''
  });

  const [items, setItems]               = useState([]);
  const [accounts, setAccounts]         = useState([]);
  const [doctors, setDoctors]           = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);

  // ── Payment entries: [{ mode_id, mode_name, mode_icon, amount }] ──
  const [payments, setPayments] = useState([]);

  // ── Modal state ──
  const [showModal, setShowModal]                 = useState(false);
  const [codeSearchResults, setCodeSearchResults] = useState([]);
  const [showCodeDropdown, setShowCodeDropdown]   = useState(false);
  const [codeStatus, setCodeStatus]               = useState(null);
  const [searchMode, setSearchMode]               = useState(null);
  const codeSearchTimer = useRef(null);
  const [nextInvoiceId, setNextInvoiceId] = useState(null);

  const [productForm, setProductForm] = useState({
    product_type: 'Frame',
    name: '', product_code: '', brand: '', model_name: '',
    color: '', size: '', material: '', shape: '',
    lens_type: '', volume: '', product_notes: '',
    purchase_price: '', rate: '',    
  disc_per: '', 
  disc_amt: '',sale_price: '',
    qty: 1, barcode: '',
    product_id: null,
  refractive_index: '' // <-- Add this
  });

  // ── Per-item lens Rx ──
  const [itemRx, setItemRx] = useState({ ...EMPTY_RX });

  // ── Derived totals ──
  const grandTotal = items.reduce((s, i) => s + Number(i.sale_price) * Number(i.qty), 0);
  const totalPaid  = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balanceDue = grandTotal - totalPaid;

  const generateBarcode = () => {
    const d = new Date().toISOString().split('T')[0].replace(/-/g, '');
    return `${d}${Math.floor(1000 + Math.random() * 9000)}`;
  };

  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_accounts`).then(res => {
      const all = Array.isArray(res.data) ? res.data : [];
      setAccounts(all.filter(a => a.account_type === 'accounts'));
      setDoctors(all.filter(a => a.account_type === 'doctors'));
    });

    // Load payment modes
    axios.get(`${API_BASE_URL}api?action=get_payment_modes`).then(res => {
      if (Array.isArray(res.data)) setPaymentModes(res.data);
    });

	// Fetch Next Invoice ID if it's a NEW sale
    if (!id) {
        axios.get(`${API_BASE_URL}api?action=get_next_invoice_id`)
            .then(res => setNextInvoiceId(res.data.next_id))
            .catch(err => console.error(err));
    }

    if (id) {
      axios.get(`${API_BASE_URL}api?action=get_sale_details&id=${id}`).then(res => {
        const { header: h, items: i, payments: p } = res.data;
        setHeader({
          ...h,
          date: h.transaction_date,
          delivery_date: h.delivery_date || '',
          account_name: h.account_name || h.supplier_name,
          mobile: h.bill_number
        });
        setItems(i.map(item => ({ ...item, qty: Math.abs(item.quantity) })));
        if (Array.isArray(p)) setPayments(p);
      });
    }
  }, [id]);

// Function to calculate age based on DOB string (YYYY-MM-DD)
const calculateAge = (dobString) => {
  if (!dobString) return "";
  const today = new Date();
  const birthDate = new Date(dobString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  // Adjust if the birthday hasn't occurred yet this year
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age > 0 ? age : 0;
};

const handlePriceChange = (field, value) => {
  // Allow empty string or just a minus/dot so users can type naturally
  if (value === '' || value === '-' || value === '.') {
    setProductForm(prev => ({ ...prev, [field]: value }));
    return;
  }

  setProductForm(prev => {
    const val = parseFloat(value) || 0;
    const currentRate = field === 'rate' ? val : parseFloat(prev.rate) || 0;
    
    let newRate = currentRate;
    let newDiscPer = prev.disc_per;
    let newDiscAmt = prev.disc_amt;
    let newSalePrice = prev.sale_price;

    if (field === 'rate') {
      newRate = val;
      // If rate changes, recalculate amount based on existing %
      newDiscAmt = (newRate * (parseFloat(prev.disc_per) || 0)) / 100;
      newSalePrice = newRate - newDiscAmt;
    } 
    else if (field === 'disc_per') {
      newDiscPer = value; // Keep as string while typing
      newDiscAmt = (newRate * (parseFloat(value) || 0)) / 100;
      newSalePrice = newRate - newDiscAmt;
    } 
    else if (field === 'disc_amt') {
      newDiscAmt = value; // Keep as string while typing
      newDiscPer = newRate > 0 ? ((parseFloat(value) || 0) / newRate) * 100 : 0;
      newSalePrice = newRate - (parseFloat(value) || 0);
    }

    return {
      ...prev,
      [field]: value,
      rate: field === 'rate' ? value : newRate,
      // Only apply .toFixed() to the fields the user is NOT currently typing in
      disc_per: field === 'disc_per' ? value : (parseFloat(newDiscPer) || 0).toFixed(2),
      disc_amt: field === 'disc_amt' ? value : (parseFloat(newDiscAmt) || 0).toFixed(2),
      sale_price: (parseFloat(newSalePrice) || 0).toFixed(2)
    };
  });
};

const handleUpdateHeader = (field, value) => {
  setHeader(prev => {
    const updated = { ...prev, [field]: value };

    // 1. Auto-set Delivery Date to Next Day if Sale Date changes
    if (field === 'date') {
      updated.delivery_date = getNextDay(value);
    }

    // 2. Auto-calculate Age if Date of Birth changes
    if (field === 'date_of_birth') {
      updated.age = calculateAge(value); // Uses the age logic we built earlier
    }

    return updated;
  });
};

  const handleAccountDropdown = (accId) => {
    const selected = accounts.find(a => parseInt(a.id) === parseInt(accId));
    if (selected) {
      setHeader({
        ...header,
        account_id: selected.id, account_name: selected.name,
        mobile: selected.mobile, gst_number: selected.gst_number || '',
        address: selected.address || '', date_of_birth: selected.date_of_birth || '',age: selected.age || ''
      });
    } else {
      setHeader({ ...header, account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '', age: '' });
    }
  };

  const handleReferDropdown = (docId) => {
    const selected = doctors.find(d => parseInt(d.id) === parseInt(docId));
    setHeader({ ...header, refer_id: selected ? selected.id : 0, refer_name: selected ? selected.name : '' });
  };
  
  

  // ── Payment helpers ──
  const addPaymentMode = (mode) => {
    if (payments.find(p => p.mode_id === mode.id)) return; // prevent duplicates
    setPayments([...payments, { mode_id: mode.id, mode_name: mode.name, mode_icon: mode.icon, amount: '' }]);
  };

  const updatePaymentAmount = (modeId, val) =>
    setPayments(payments.map(p => p.mode_id === modeId ? { ...p, amount: val } : p));

  const removePayment = (modeId) =>
    setPayments(payments.filter(p => p.mode_id !== modeId));

  // Quick-fill remaining balance into the selected payment row
  const fillBalance = (modeId) => {
    const otherPaid = payments
      .filter(p => p.mode_id !== modeId)
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const remaining = Math.max(0, grandTotal - otherPaid);
    setPayments(payments.map(p => p.mode_id === modeId ? { ...p, amount: remaining.toFixed(2) } : p));
  };

  const handleSave = async () => {
    if (items.length === 0) return alert("Add items first");
    if (payments.length === 0) return alert("Add at least one payment mode");
    try {
      const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, {
        header: { ...header, id, total_amount: grandTotal, paid_amount: totalPaid, balance_amount: balanceDue },
        items,
        payments
      });
      if (res.data.status === 'success') { alert(res.data.message); navigate('/sales-report'); }
      else { alert("Error: " + res.data.message); }
    } catch (err) { alert("Failed to save order."); }
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleFocus = (e) => e.target.select();
  const looksLikeBarcode = (val) => /^\d{8,}$/.test(val.trim());

  const handleProductCodeChange = (val) => {
    setProductForm(prev => ({ ...prev, product_code: val }));
    setCodeStatus(null);
    setSearchMode(null);
    clearTimeout(codeSearchTimer.current);

    if (val.length < 2) {
      setShowCodeDropdown(false);
      setCodeSearchResults([]);
      return;
    }

    codeSearchTimer.current = setTimeout(async () => {
      try {
        const isBarcode = looksLikeBarcode(val);
        setSearchMode(isBarcode ? 'barcode' : 'code');

        const res = await axios.get(
          `${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}&search_barcode=1`
        );

        if (Array.isArray(res.data) && res.data.length > 0) {
          setCodeSearchResults(res.data);
          setShowCodeDropdown(true);

          if (isBarcode) {
            const exactMatch = res.data.find(p => String(p.barcode).trim() === val.trim());
            if (exactMatch) { selectCodeSuggestion(exactMatch); return; }
          }
        } else {
          setCodeSearchResults([]);
          setShowCodeDropdown(false);
          setCodeStatus('not_found');
        }
      } catch (err) { console.error(err); }
    }, 400);
  };

  const selectCodeSuggestion = (p) => {
    setProductForm({
      product_type:   p.product_type   || 'Frame',
      name:           p.name           || '',
      product_code:   p.product_code   || '',
      brand:          p.brand          || '',
      model_name:     p.model_name     || '',
      color:          p.color          || '',
      size:           p.size           || '',
      material:       p.material       || '',
      shape:          p.shape          || '',
      lens_type:      p.lens_type      || '',
      volume:         p.volume         || '',
      product_notes:  p.product_notes  || '',
      purchase_price: p.purchase_price || '',
      sale_price:     p.sale_price     || '',
	  refractive_index: p.refractive_index || '', // <-- Add this
      qty:            1,
      barcode:        p.barcode        || generateBarcode(),
      product_id:     p.product_id     || null
    });
    setCodeStatus('found');
    setShowCodeDropdown(false);
  };

  const handleProductFormSubmit = async (e) => {
    e.preventDefault();
    try {
      // Merge per-item Rx into the item payload (only for Lens type)
      const rxPayload = productForm.product_type === 'Lens' ? itemRx : {};

      if (codeStatus === 'found' && productForm.product_id) {
        setItems([...items, {
          ...productForm,
          ...rxPayload,
          id: productForm.product_id,
          qty: productForm.qty || 1,
          barcode: productForm.barcode || generateBarcode()
        }]);
        closeModal();
      } else {
        const barcode = productForm.barcode || generateBarcode();
        const res = await axios.post(`${API_BASE_URL}api?action=save_product_with_purchase`, {
          ...productForm,
          barcode,
          date: header.date
        });
        if (res.data.status === 'success') {
          setItems([...items, {
            ...productForm,
            ...rxPayload,
            product_id: res.data.product_id,
            id:         res.data.product_id,
            qty:        productForm.qty || 1,
            barcode
          }]);
          closeModal();
        } else {
          alert("Error: " + res.data.message);
        }
      }
    } catch (err) { alert("Failed to add product"); }
  };

  const closeModal = () => {
    setShowModal(false);
    setCodeStatus(null);
    setSearchMode(null);
    setCodeSearchResults([]);
    setShowCodeDropdown(false);
    setItemRx({ ...EMPTY_RX });
    setProductForm({
      product_type: 'Frame', name: '', product_code: '', brand: '', model_name: '',
      color: '', size: '', material: '', shape: '', lens_type: '', volume: '',
      product_notes: '', purchase_price: '', sale_price: '', qty: 1, barcode: '',refractive_index: '', product_id: null
    });
  };
  
const editItem = (index) => {
  const item = items[index];
  
  // 1. Populate the Rx Matrix first
  const existingRx = {
    dv_re_sph: item.dv_re_sph || '', dv_re_cyl: item.dv_re_cyl || '', dv_re_axis: item.dv_re_axis || '', dv_re_pd: item.dv_re_pd || '', dv_re_va: item.dv_re_va || '',
    dv_le_sph: item.dv_le_sph || '', dv_le_cyl: item.dv_le_cyl || '', dv_le_axis: item.dv_le_axis || '', dv_le_pd: item.dv_le_pd || '', dv_le_va: item.dv_le_va || '',
    nv_re_sph: item.nv_re_sph || '', nv_re_cyl: item.nv_re_cyl || '', nv_re_axis: item.nv_re_axis || '', nv_re_pd: item.nv_re_pd || '', nv_re_va: item.nv_re_va || '',
    nv_le_sph: item.nv_le_sph || '', nv_le_cyl: item.nv_le_cyl || '', nv_le_axis: item.nv_le_axis || '', nv_le_pd: item.nv_le_pd || '', nv_le_va: item.nv_le_va || '',
    add_re_sph: item.add_re_sph || '', add_le_sph: item.add_le_sph || '',
    lens_type_note: item.lens_type_note || ''
  };
  
  setItemRx(existingRx);

  // 2. Populate the main product form
  setProductForm({
    ...item,
    qty: item.qty || 1,
    product_id: item.product_id || item.id 
  });

  setCodeStatus('found');
  setItems(items.filter((_, i) => i !== index));
  setShowModal(true);
};

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-green-600 min-h-screen">

      {/* Page Title */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold uppercase">
            {id ? 'Edit Sale Order' : 'New Sale Order'}
        </h2>
        <span className="bg-slate-800 text-white px-3 py-1 rounded text-sm font-mono font-bold">
            INV-#{id || nextInvoiceId || '...'}
        </span>
    </div>
        {id && <button onClick={() => navigate('/sales-report')} className="text-red-500 font-bold">Cancel</button>}
      </div>

      {/* Header Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded border text-left">
    <div>
    <label className="text-[10px] font-bold uppercase text-blue-600">Sale Date</label>
    <input 
      type="date" 
      className="w-full border p-2 rounded text-xs bg-yellow-50 font-bold outline-none"
      value={header.date} 
      onChange={e => handleUpdateHeader('date', e.target.value)} 
    />
  </div>
       {/* Delivery Date - Automatically updates to Next Day, but editable */}
 <div>
    <label className="text-[10px] font-bold uppercase text-orange-600">Delivery Date</label>
    <input 
      type="date" 
      className="w-full border p-2 rounded text-xs bg-orange-50 font-bold outline-none focus:border-orange-400"
      value={header.delivery_date || ''} 
      onChange={e => handleUpdateHeader('delivery_date', e.target.value)} 
    />
  </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">2. Customer Name</label>
          <select className="w-full border p-2 rounded text-xs bg-white font-bold outline-none"
            value={header.account_id} onChange={e => handleAccountDropdown(e.target.value)}>
            <option value="0">-- NEW / MANUAL --</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name.toUpperCase()}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">3. Edit Name</label>
          <input className="w-full border p-2 rounded text-xs uppercase font-bold outline-none"
            value={header.account_name} onChange={e => handleUpdateHeader('account_name', e.target.value)} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">4. Mobile No</label>
          <input className="w-full border p-2 rounded text-xs outline-none"
            value={header.mobile} onChange={e => handleUpdateHeader('mobile', e.target.value)} onFocus={handleFocus} />
        </div>
      {/* GSTIN - Hidden from UI but preserved in header state */}
<input 
  type="hidden" 
  value={header.gst_number || ''} 
/>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Date of Birth</label>
          <input type="date" className="w-full border p-2 rounded text-xs outline-none"
            value={header.date_of_birth} onChange={e => handleUpdateHeader('date_of_birth', e.target.value)} />
        </div>
		{/* NEW FIELD: Age */}
<div>
  <label className="text-[10px] font-bold uppercase text-blue-600">Age</label>
  <input type="number" className="w-full border p-2 rounded text-xs font-bold outline-none focus:border-blue-400"
    placeholder="Years"
    value={header.age} onChange={e => handleUpdateHeader('age', e.target.value)} />
</div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Customer Address</label>
          <input className="w-full border p-2 rounded text-xs outline-none"
            value={header.address} onChange={e => handleUpdateHeader('address', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-red-600">Referred By (Doctor)</label>
          <select className="w-full border p-2 rounded text-xs bg-white font-bold text-red-700 outline-none"
            value={header.refer_id} onChange={e => handleReferDropdown(e.target.value)}>
            <option value="0">-- SELF / DIRECT --</option>
            {doctors.map(d => <option key={d.id} value={d.id}>DR. {d.name.toUpperCase()}</option>)}
          </select>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full text-left text-xs mb-4">
        <thead className="bg-slate-800 text-white uppercase tracking-tight">
          <tr>
            <th className="p-3">Description</th>
            <th className="p-3">Barcode</th>
            <th className="p-3 text-right">Price ₹</th>
            <th className="p-3 text-center">Qty</th>
            <th className="p-3 text-right">Subtotal</th>
            <th className="p-3 text-center">Action</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan="6" className="p-6 text-center text-slate-400 italic text-xs">
                No items added. Click "+ Add / Search Product" to begin.
              </td>
            </tr>
          )}
          {items.map((item, idx) => (
            <tr key={idx} className="border-b hover:bg-slate-50 transition">
              <td className="p-3">
                <div className="font-bold uppercase text-blue-700">{item.name}</div>
                <div className="text-[9px] text-slate-400">[{item.product_code}] | {item.brand}</div>
                {/* Show Rx summary badge only if Lens and has Rx data */}
                {item.product_type === 'Lens' && (item.dv_re_sph || item.dv_le_sph) && (
                  <div className="mt-1 text-[9px] text-purple-600 font-bold bg-purple-50 rounded px-1 py-0.5 inline-block">
                    Rx: RE {item.dv_re_sph || '–'}/{item.dv_re_cyl || '–'}/{item.dv_re_axis || '–'} &nbsp;|&nbsp;
                    LE {item.dv_le_sph || '–'}/{item.dv_le_cyl || '–'}/{item.dv_le_axis || '–'}
                  </div>
                )}
              </td>
              <td className="p-3 font-mono text-slate-500 font-bold text-[10px]">{item.barcode}</td>
              <td className="p-3 text-right">
                <input type="number" className="border p-1 w-20 text-right font-bold rounded outline-none"
                  value={item.sale_price} onFocus={handleFocus}
                  onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
              </td>
              <td className="p-3 text-center">
                <input type="number" className="border p-1 w-12 text-center rounded outline-none"
                  value={item.qty} onFocus={handleFocus}
                  onChange={e => updateItem(idx, 'qty', e.target.value)} />
              </td>
              <td className="p-3 text-right font-black text-slate-700 text-sm">
                ₹{(Number(item.sale_price) * Number(item.qty)).toFixed(2)}
              </td>
             <td className="p-3 text-center flex gap-2 justify-center">
  {/* Edit Button */}
  <button 
    onClick={() => editItem(idx)}
    className="text-blue-500 font-bold hover:scale-125 transition"
    title="Edit Item"
  >
    📝
  </button>
  
  {/* Existing Delete Button */}
  <button 
    onClick={() => setItems(items.filter((_, i) => i !== idx))}
    className="text-red-500 font-bold hover:scale-125 transition"
  >
    ✕
  </button>
</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ── PAYMENT SECTION ──────────────────────────────────────── */}
      <div className="mb-4 bg-slate-50 border rounded overflow-hidden">

        {/* Header row */}
        <div className="bg-slate-800 text-white text-[11px] font-black p-2 uppercase tracking-widest flex justify-between items-center">
          <span>💳 Payment Collection</span>
          <span className="text-green-300 text-sm font-black">Total: ₹{grandTotal.toFixed(2)}</span>
        </div>

        {/* Payment mode quick-add buttons */}
        <div className="p-3 border-b bg-white">
          <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Add Payment Mode:</p>
          <div className="flex flex-wrap gap-2">
            {paymentModes.map(mode => {
              const already = payments.some(p => p.mode_id === mode.id);
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => addPaymentMode(mode)}
                  disabled={already}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-bold border transition
                    ${already
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700'
                    }`}
                >
                  <span>{mode.icon}</span>
                  <span>{mode.name}</span>
                  {already && <span className="text-green-600">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment rows */}
        {payments.length > 0 && (
          <div className="p-3 space-y-2">
            {payments.map((pmt) => (
              <div key={pmt.mode_id} className="flex items-center gap-3">
                {/* Mode label */}
                <div className="flex items-center gap-1.5 w-36 shrink-0">
                  <span className="text-lg">{pmt.mode_icon}</span>
                  <span className="text-xs font-bold text-slate-700">{pmt.mode_name}</span>
                </div>
                {/* Amount input */}
                <div className="flex items-center border-2 border-slate-300 rounded overflow-hidden flex-1 focus-within:border-green-500 transition">
                  <span className="px-2 text-xs font-bold text-slate-500 bg-slate-100 border-r border-slate-300 h-full flex items-center">₹</span>
                  <input
                    type="number"
                    className="flex-1 p-2 text-sm font-black outline-none bg-white"
                    placeholder="0.00"
                    value={pmt.amount}
                    onFocus={handleFocus}
                    onChange={e => updatePaymentAmount(pmt.mode_id, e.target.value)}
                  />
                </div>
                {/* Fill balance shortcut */}
                <button
                  type="button"
                  onClick={() => fillBalance(pmt.mode_id)}
                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 whitespace-nowrap px-2 py-1 border border-blue-300 rounded hover:bg-blue-50 transition"
                  title="Fill remaining balance"
                >
                  Fill ₹{Math.max(0, grandTotal - payments.filter(p => p.mode_id !== pmt.mode_id).reduce((s, p) => s + (Number(p.amount) || 0), 0)).toFixed(2)}
                </button>
                {/* Remove */}
                <button type="button" onClick={() => removePayment(pmt.mode_id)}
                  className="text-red-400 hover:text-red-600 font-bold text-lg leading-none">✕</button>
              </div>
            ))}
          </div>
        )}

        {/* Summary bar */}
        {payments.length > 0 && (
          <div className="px-3 pb-3 pt-1 border-t border-dashed border-slate-200 flex gap-6 text-xs font-bold">
            <div className="text-green-700">
              Paid: <span className="text-base font-black">₹{totalPaid.toFixed(2)}</span>
            </div>
            <div className={balanceDue > 0 ? 'text-red-600' : balanceDue < 0 ? 'text-orange-500' : 'text-green-600'}>
              {balanceDue > 0 ? 'Balance Due:' : balanceDue < 0 ? 'Change / Excess:' : '✅ Fully Paid:'}
              <span className="text-base font-black ml-1">₹{Math.abs(balanceDue).toFixed(2)}</span>
            </div>
            {balanceDue < 0 && (
              <div className="text-[10px] text-orange-400 font-normal self-center">
                Return ₹{Math.abs(balanceDue).toFixed(2)} change to customer
              </div>
            )}
          </div>
        )}

        {payments.length === 0 && (
          <div className="p-4 text-center text-slate-400 text-xs italic">
            Click a payment mode above to add it
          </div>
        )}
      </div>
      {/* ── END PAYMENT SECTION ──────────────────────────────────── */}

      {/* Bottom bar */}
      <div className="flex justify-between items-center bg-slate-50 p-4 border rounded">
        <button onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-6 py-2 rounded font-bold shadow-lg uppercase text-xs hover:bg-blue-700 transition">
          + Add / Search Product
        </button>
        <div className="text-right">
          <p className="text-2xl font-black text-green-700 uppercase leading-none">
            Total: ₹{grandTotal.toFixed(2)}
          </p>
          {payments.length > 0 && (
            <p className={`text-xs font-bold mt-0.5 ${balanceDue > 0 ? 'text-red-500' : 'text-green-600'}`}>
              {balanceDue > 0 ? `Balance Due: ₹${balanceDue.toFixed(2)}` : `Paid: ₹${totalPaid.toFixed(2)}`}
            </p>
          )}
          <button onClick={handleSave}
            className="mt-2 bg-green-600 text-white px-10 py-3 rounded font-black shadow-lg uppercase transition-all active:scale-95 hover:bg-green-700">
            Complete Sale
          </button>
        </div>
      </div>

      {/* ===== PRODUCT MODAL ===== */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl shadow-2xl max-h-[90vh] flex flex-col">

            {/* Modal Header */}
            <div className="p-3 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-black text-slate-800 text-sm uppercase">Add / Search Product</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Type <span className="font-bold text-blue-600">product code</span> or scan/type a <span className="font-bold text-purple-600">barcode</span> to auto-fill — or fill manually to add new
                </p>
              </div>
              <button type="button" onClick={closeModal}
                className="text-slate-400 text-xl font-bold hover:text-slate-600">&times;</button>
            </div>

            <form onSubmit={handleProductFormSubmit} className="overflow-y-auto">
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">

                <div className="md:col-span-3 border-t border-dashed border-slate-200" />

                {/* Product Category */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Product Category</label>
                  <select className="border p-2 rounded text-xs bg-slate-50 font-bold"
                    value={productForm.product_type}
                    onChange={e => setProductForm({ ...productForm, product_type: e.target.value })}>
                    <option value="Frame">Frame</option>
                    <option value="Lens">Lens</option>
                    <option value="Contact Lens">Contact Lens</option>
                    <option value="Sunglasses">Sunglasses</option>
                    <option value="Solutions">Solutions</option>
                  </select>
                </div>
				
				  {/* Product Code / Barcode Search */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold uppercase mb-1" style={{
                    color: searchMode === 'barcode' ? '#7c3aed' : '#2563eb'
                  }}>
                    {searchMode === 'barcode' ? '🔖 Barcode Search' : '🔍 Product Code'}
                    <span className="ml-1 normal-case font-normal text-slate-400">
                      {searchMode === 'barcode' ? '● barcode detected' : '● code / barcode'}
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      autoFocus
                      required
                      className={`w-full border-2 p-2 rounded text-xs font-mono font-bold uppercase outline-none transition
                        ${codeStatus === 'found'     ? 'border-green-500 bg-green-50'    : ''}
                        ${codeStatus === 'not_found' ? 'border-orange-400 bg-orange-50'  : ''}
                        ${codeStatus === null && searchMode === 'barcode' ? 'border-purple-400 bg-purple-50' : ''}
                        ${codeStatus === null && searchMode !== 'barcode' ? 'border-blue-400 bg-blue-50'    : ''}
                      `}
                      placeholder="Type product code or scan barcode..."
                      value={productForm.product_code}
                      onChange={e => handleProductCodeChange(e.target.value)}
                      onBlur={() => setTimeout(() => setShowCodeDropdown(false), 200)}
                      autoComplete="off"
                    />

                    {showCodeDropdown && codeSearchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                        {codeSearchResults.map((p, i) => (
                          <div key={i}
                            onMouseDown={() => selectCodeSuggestion(p)}
                            className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0 flex justify-between items-center">
                            <div>
                              <span className="font-mono font-bold text-blue-700">{p.product_code}</span>
                              <span className="text-slate-700 font-bold ml-2 uppercase">{p.name}</span>
                              <span className="text-slate-400 ml-1 text-[10px]">| {p.brand}</span>
                            </div>
                            <div className="text-right text-[10px] text-slate-400 shrink-0 ml-2">
                              <div className="font-mono text-purple-600">BC: {p.barcode}</div>
                              <div className="text-green-600 font-bold">MRP ₹{p.sale_price}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {codeStatus === 'found' && (
                      <div className="text-green-600 font-bold text-[10px] mt-0.5">
                        ✅ Found in purchase records
                        {searchMode === 'barcode' && <span className="ml-1 text-purple-600">(via barcode)</span>}
                      </div>
                    )}
                    {codeStatus === 'not_found' && (
                      <div className="text-orange-500 font-bold text-[10px] mt-0.5">⚠️ New product — fill details below</div>
                    )}
                  </div>
                </div>

                {/* Display Name */}
                <div className="md:col-span-2 flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Display Name</label>
                  <input required className="border p-2 rounded text-xs font-bold uppercase"
                    placeholder="e.g. RAY-BAN AVIATOR GOLD 58"
                    value={productForm.name}
                    onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
                </div>

              

                {/* Brand */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Brand</label>
                  <input className="border p-2 rounded text-xs"
                    value={productForm.brand}
                    onChange={e => setProductForm({ ...productForm, brand: e.target.value })} />
                </div>

                {/* Hidden Fields: Active in state/backend, but invisible in UI */}
<input type="hidden" value={productForm.model_name} />
<input type="hidden" value={productForm.color} />
<input type="hidden" value={productForm.size} />

                {/* Purchase Price - Hidden from UI but exists in state */}
<input 
  type="hidden" 
  value={productForm.purchase_price} 
/>

        <div className="grid grid-cols-3 gap-2 md:col-span-3 mt-2">
  <div className="flex flex-col">
    <label className="text-[10px] font-bold text-blue-600 uppercase mb-1">Rate ₹</label>
    <input 
      type="text" 
      inputMode="decimal"
      className="border p-2 rounded text-xs font-bold bg-blue-50 outline-none focus:border-blue-500"
      value={productForm.rate} 
      onFocus={(e) => e.target.select()} 
      onChange={e => handlePriceChange('rate', e.target.value)} 
    />
  </div>

  {/* Discount % Field */}
  <div className="flex flex-col">
    <label className="text-[10px] font-bold text-orange-600 uppercase mb-1">Disc %</label>
    <input 
      type="text" 
      inputMode="decimal"
      className="border p-2 rounded text-xs font-bold outline-none focus:border-orange-500"
      value={productForm.disc_per} 
      onFocus={(e) => e.target.select()} 
      onChange={e => handlePriceChange('disc_per', e.target.value)} 
    />
  </div>

  {/* Discount Amount Field */}
  <div className="flex flex-col">
    <label className="text-[10px] font-bold text-orange-600 uppercase mb-1">Disc Amt ₹</label>
    <input 
      type="text" 
      inputMode="decimal"
      className="border p-2 rounded text-xs font-bold outline-none focus:border-orange-500"
      value={productForm.disc_amt} 
      onFocus={(e) => e.target.select()} 
      onChange={e => handlePriceChange('disc_amt', e.target.value)} 
    />
  </div>
</div>

<div className="flex flex-col">
  <label className="text-[10px] font-bold text-green-600 uppercase mb-1">Final Sale Price ₹</label>
  <input type="number" readOnly className="border p-2 rounded text-xs font-black bg-green-50 text-green-700"
    value={productForm.sale_price} />
</div>

                {/* Qty */}
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Qty</label>
                  <input type="number" className="border p-2 rounded text-xs font-bold text-center"
                    value={productForm.qty}
                    onChange={e => setProductForm({ ...productForm, qty: e.target.value })} />
                </div>

                {/* Hidden barcode (auto-generated) */}
                <div className="md:col-span-2 flex flex-col hidden">
                  <div className="flex gap-2">
                    <input className="border p-2 rounded text-xs font-mono flex-1"
                      value={productForm.barcode}
                      onChange={e => setProductForm({ ...productForm, barcode: e.target.value })}
                      placeholder="Auto-generated if empty" />
                    <button type="button"
                      onClick={() => setProductForm({ ...productForm, barcode: generateBarcode() })}
                      className="bg-slate-200 hover:bg-slate-300 px-3 rounded text-xs transition">🔄</button>
                  </div>
                </div>

                {/* Frame / Sunglasses specific fields */}
                {(productForm.product_type === 'Frame' || productForm.product_type === 'Sunglasses') && (
                  <>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Material</label>
                      <input className="border p-2 rounded text-xs"
                        value={productForm.material}
                        onChange={e => setProductForm({ ...productForm, material: e.target.value })} />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Shape</label>
                      <input className="border p-2 rounded text-xs"
                        value={productForm.shape}
                        onChange={e => setProductForm({ ...productForm, shape: e.target.value })} />
                    </div>
                  </>
                )}

               
                {/* Lens specific: Type + Refractive Index + Rx Matrix */}
{productForm.product_type === 'Lens' && (
  <>
    <div className="flex flex-col">
      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Lens Type</label>
      <input className="border p-2 rounded text-xs"
        placeholder="e.g. Single Vision, Progressive"
        value={productForm.lens_type}
        onChange={e => setProductForm({ ...productForm, lens_type: e.target.value })} />
    </div>

    {/* UPDATED FIELD: Manual Refractive Index */}
    <div className="flex flex-col">
      <label className="text-[10px] font-bold text-blue-600 uppercase mb-1">Refractive Index (Index)</label>
      <input 
        className="border p-2 rounded text-xs font-bold bg-blue-50 outline-none focus:border-blue-400"
        placeholder="e.g. 1.61, 1.67, 1.74"
        value={productForm.refractive_index}
        onChange={e => setProductForm({ ...productForm, refractive_index: e.target.value })} 
      />
    </div>

    <LensRxMatrix rx={itemRx} onChange={setItemRx} />
  </>
)}

                {/* Solutions specific field */}
                {productForm.product_type === 'Solutions' && (
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Volume (ml)</label>
                    <input className="border p-2 rounded text-xs"
                      value={productForm.volume}
                      onChange={e => setProductForm({ ...productForm, volume: e.target.value })} />
                  </div>
                )}

                {/* Notes */}
                <div className="md:col-span-3 flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Technical Notes</label>
                  <textarea className="border p-2 rounded text-xs" rows="2"
                    value={productForm.product_notes}
                    onChange={e => setProductForm({ ...productForm, product_notes: e.target.value })} />
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-3 bg-slate-50 flex justify-between items-center border-t sticky bottom-0">
                <div className="text-[10px] text-slate-400">
                  {codeStatus === 'found'     && '✅ Existing purchase record — added directly to sale'}
                  {codeStatus === 'not_found' && '⚠️ New product — will be saved to Products & Purchase tables first'}
                  {codeStatus === null        && 'Search by product code or barcode above, or fill manually for a new product'}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={closeModal}
                    className="px-5 py-1.5 rounded text-xs font-bold text-slate-600 hover:bg-slate-200 transition">
                    Cancel
                  </button>
                  <button type="submit"
                    className="bg-green-600 text-white px-7 py-1.5 rounded text-xs font-bold shadow hover:bg-green-700 transition">
                    {codeStatus === 'found' ? '✅ Add to Sale' : '💾 Save & Add to Sale'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}