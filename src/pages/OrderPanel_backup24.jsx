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

const EMPTY_RX = {
  dv_re_sph: '', dv_re_cyl: '', dv_re_axis: '', dv_re_pd: '', dv_re_va: '',
  dv_le_sph: '', dv_le_cyl: '', dv_le_axis: '', dv_le_pd: '', dv_le_va: '',
  nv_re_sph: '', nv_re_cyl: '', nv_re_axis: '', nv_re_pd: '', nv_re_va: '',
  nv_le_sph: '', nv_le_cyl: '', nv_le_axis: '', nv_le_pd: '', nv_le_va: '',
  add_re_sph: '', add_r_cyl: '', add_r_axis: '', add_r_pd: '', add_r_va: '',
  add_l_sph: '', add_l_cyl: '', add_l_axis: '', add_l_pd: '', add_l_va: '',
  lens_type_note: ''
};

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
  const handleCellUpdate = (field, val) => {
    onChange(prev => {
      const updated = { ...prev, [field]: val };

   const calcNV = (dvVal, addVal) => {
  const dv = parseFloat(dvVal);
  const add = parseFloat(addVal);
  
  if (!isNaN(dv) && !isNaN(add)) {
    const sum = dv + add;
    // If the sum is 0 or positive, add the '+' prefix. 
    // If it's negative, toFixed(2) automatically keeps the '-' sign.
    return sum >= 0 ? '+' + sum.toFixed(2) : sum.toFixed(2);
  }
  return '';
};

      const calcADD = (dvVal, nvVal) => {
        const dv = parseFloat(dvVal);
        const nv = parseFloat(nvVal);
        if (!isNaN(dv) && !isNaN(nv)) {
          //const result = Math.abs(nv) - Math.abs(dv);
          //return result >= 0 ? '+' + result.toFixed(2) : result.toFixed(2);
		  const result = Math.abs(nv - dv);
		  return '+' + result.toFixed(2);
        }
        return '';
      };

      if (field === 'dv_re_sph' || field === 'add_re_sph')
        updated.nv_re_sph = calcNV(field === 'dv_re_sph' ? val : prev.dv_re_sph, field === 'add_re_sph' ? val : prev.add_re_sph);
      if (field === 'dv_re_sph' || field === 'nv_re_sph')
        updated.add_re_sph = calcADD(field === 'dv_re_sph' ? val : prev.dv_re_sph, field === 'nv_re_sph' ? val : prev.nv_re_sph);

      if (field === 'dv_re_cyl' || field === 'add_r_cyl')
        updated.nv_re_cyl = calcNV(field === 'dv_re_cyl' ? val : prev.dv_re_cyl, field === 'add_r_cyl' ? val : prev.add_r_cyl);
      if (field === 'dv_re_cyl' || field === 'nv_re_cyl')
        updated.add_r_cyl = calcADD(field === 'dv_re_cyl' ? val : prev.dv_re_cyl, field === 'nv_re_cyl' ? val : prev.nv_re_cyl);

      if (field === 'dv_re_axis' || field === 'add_r_axis')
        updated.nv_re_axis = calcNV(field === 'dv_re_axis' ? val : prev.dv_re_axis, field === 'add_r_axis' ? val : prev.add_r_axis);
      if (field === 'dv_re_axis' || field === 'nv_re_axis')
        updated.add_r_axis = calcADD(field === 'dv_re_axis' ? val : prev.dv_re_axis, field === 'nv_re_axis' ? val : prev.nv_re_axis);

      if (field === 'dv_re_pd' || field === 'add_r_pd')
        updated.nv_re_pd = calcNV(field === 'dv_re_pd' ? val : prev.dv_re_pd, field === 'add_r_pd' ? val : prev.add_r_pd);
      if (field === 'dv_re_pd' || field === 'nv_re_pd')
        updated.add_r_pd = calcADD(field === 'dv_re_pd' ? val : prev.dv_re_pd, field === 'nv_re_pd' ? val : prev.nv_re_pd);

      if (field === 'dv_le_sph' || field === 'add_l_sph')
        updated.nv_le_sph = calcNV(field === 'dv_le_sph' ? val : prev.dv_le_sph, field === 'add_l_sph' ? val : prev.add_l_sph);
      if (field === 'dv_le_sph' || field === 'nv_le_sph')
        updated.add_l_sph = calcADD(field === 'dv_le_sph' ? val : prev.dv_le_sph, field === 'nv_le_sph' ? val : prev.nv_le_sph);

      if (field === 'dv_le_cyl' || field === 'add_l_cyl')
        updated.nv_le_cyl = calcNV(field === 'dv_le_cyl' ? val : prev.dv_le_cyl, field === 'add_l_cyl' ? val : prev.add_l_cyl);
      if (field === 'dv_le_cyl' || field === 'nv_le_cyl')
        updated.add_l_cyl = calcADD(field === 'dv_le_cyl' ? val : prev.dv_le_cyl, field === 'nv_le_cyl' ? val : prev.nv_le_cyl);

      if (field === 'dv_le_axis' || field === 'add_l_axis')
        updated.nv_le_axis = calcNV(field === 'dv_le_axis' ? val : prev.dv_le_axis, field === 'add_l_axis' ? val : prev.add_l_axis);
      if (field === 'dv_le_axis' || field === 'nv_le_axis')
        updated.add_l_axis = calcADD(field === 'dv_le_axis' ? val : prev.dv_le_axis, field === 'nv_le_axis' ? val : prev.nv_le_axis);

      if (field === 'dv_le_pd' || field === 'add_l_pd')
        updated.nv_le_pd = calcNV(field === 'dv_le_pd' ? val : prev.dv_le_pd, field === 'add_l_pd' ? val : prev.add_l_pd);
      if (field === 'dv_le_pd' || field === 'nv_le_pd')
        updated.add_l_pd = calcADD(field === 'dv_le_pd' ? val : prev.dv_le_pd, field === 'nv_le_pd' ? val : prev.nv_le_pd);

      return updated;
    });
  };

  return (
    <div className="md:col-span-3 mt-1">
      <div className="bg-slate-800 text-white text-[10px] font-black p-1.5 text-center uppercase tracking-widest rounded-t">
        Lens Prescription (for this item)
      </div>
      <div className="border border-slate-300 rounded-b text-black overflow-hidden">
        <div className="grid grid-cols-11 bg-slate-100 text-[8px] font-bold text-center uppercase border-b border-slate-300">
          <div className="p-1 border-r border-slate-300"></div>
          <div className="p-1 border-r border-slate-300 bg-blue-50  text-blue-700">SPH</div>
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
        <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">DV</div>
          <RxCell field="dv_re_sph"  value={rx.dv_re_sph}  onChange={handleCellUpdate} />
          <RxCell field="dv_re_cyl"  value={rx.dv_re_cyl}  onChange={handleCellUpdate} />
          <RxCell field="dv_re_axis" value={rx.dv_re_axis} onChange={handleCellUpdate} />
          <RxCell field="dv_re_pd"   value={rx.dv_re_pd}   onChange={handleCellUpdate} />
          <RxCell field="dv_re_va"   value={rx.dv_re_va}   onChange={handleCellUpdate} />
          <RxCell field="dv_le_sph"  value={rx.dv_le_sph}  onChange={handleCellUpdate} />
          <RxCell field="dv_le_cyl"  value={rx.dv_le_cyl}  onChange={handleCellUpdate} />
          <RxCell field="dv_le_axis" value={rx.dv_le_axis} onChange={handleCellUpdate} />
          <RxCell field="dv_le_pd"   value={rx.dv_le_pd}   onChange={handleCellUpdate} />
          <RxCell field="dv_le_va"   value={rx.dv_le_va}   onChange={handleCellUpdate} />
        </div>
        <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">NV</div>
          {['nv_re_sph','nv_re_cyl','nv_re_axis','nv_re_pd','nv_re_va'].map(f => (
            <input key={f}
              className="w-full h-8 p-1 text-center font-bold outline-none text-xs border-r border-b border-slate-300 bg-blue-50 text-blue-700"
              value={rx[f] || ''} onChange={e => handleCellUpdate(f, e.target.value)}
              placeholder="auto" title="Auto-calculated: DV + ADD" />
          ))}
          {['nv_le_sph','nv_le_cyl','nv_le_axis','nv_le_pd','nv_le_va'].map(f => (
            <input key={f}
              className="w-full h-8 p-1 text-center font-bold outline-none text-xs border-r border-b border-slate-300 bg-blue-50 text-blue-700"
              value={rx[f] || ''} onChange={e => handleCellUpdate(f, e.target.value)}
              placeholder="auto" title="Auto-calculated: DV + ADD" />
          ))}
        </div>
        {/* <div className="grid grid-cols-11 h-8">
          <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">ADD</div>
          <RxCell field="add_re_sph" value={rx.add_re_sph} onChange={handleCellUpdate} />
          <RxCell field="add_r_cyl"  value={rx.add_r_cyl}  onChange={handleCellUpdate} />
          <RxCell field="add_r_axis" value={rx.add_r_axis} onChange={handleCellUpdate} />
          <RxCell field="add_r_pd"   value={rx.add_r_pd}   onChange={handleCellUpdate} />
          <RxCell field="add_r_va"   value={rx.add_r_va}   onChange={handleCellUpdate} />
          <RxCell field="add_l_sph"  value={rx.add_l_sph}  onChange={handleCellUpdate} />
          <RxCell field="add_l_cyl"  value={rx.add_l_cyl}  onChange={handleCellUpdate} />
          <RxCell field="add_l_axis" value={rx.add_l_axis} onChange={handleCellUpdate} />
          <RxCell field="add_l_pd"   value={rx.add_l_pd}   onChange={handleCellUpdate} />
          <RxCell field="add_l_va"   value={rx.add_l_va}   onChange={handleCellUpdate} />
        </div> */}
        <div className="grid grid-cols-11 h-8">
  <div className="flex items-center justify-center bg-slate-100 text-[10px] font-black border-r border-b border-slate-300 text-slate-600">ADD</div>
  <RxCell field="add_re_sph" value={rx.add_re_sph} onChange={handleCellUpdate} />
  <td colSpan={4} />
  {/* spacer for CYL, AXIS, PD, VA — right eye */}
  <div className="col-span-3 border-r border-b border-slate-200 bg-slate-50" />
  <RxCell field="add_l_sph"  value={rx.add_l_sph}  onChange={handleCellUpdate} />
  {/* spacer for CYL, AXIS, PD, VA — left eye */}
  <div className="col-span-4 border-b border-slate-200 bg-slate-50" />
</div>
      </div>
    </div>
  );
}

export default function OrderPanel() {
  const { id } = useParams();
  const navigate = useNavigate();

  const getNextDay = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    date.setDate(date.getDate() + 1);
    return date.toISOString().split('T')[0];
  };

  const [header, setHeader] = useState({
    date: new Date().toISOString().split('T')[0],
    delivery_date: getNextDay(new Date().toISOString().split('T')[0]),
    account_id: 0, account_name: '', mobile: '', gst_number: '', address: '',
    date_of_birth: '', age: '', refer_id: 0, refer_name: '', invoice_number: '',
    dv_re_sph: '', dv_re_cyl: '', dv_re_axis: '', dv_re_pd: '', dv_re_va: '',
    dv_le_sph: '', dv_le_cyl: '', dv_le_axis: '', dv_le_pd: '', dv_le_va: '',
    nv_re_sph: '', nv_re_cyl: '', nv_re_axis: '', nv_re_pd: '', nv_re_va: '',
    nv_le_sph: '', nv_le_cyl: '', nv_le_axis: '', nv_le_pd: '', nv_le_va: '',
    add_re_sph: '', add_le_sph: '', lens_type_note: ''
  });

  const [items, setItems]               = useState([]);
  const [accounts, setAccounts]         = useState([]);
  const accRef                          = useRef(null);
  const [accSearch, setAccSearch]       = useState('');
  const [showAccDrop, setShowAccDrop]   = useState(false);
  const [doctors, setDoctors]           = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);
  const [payments, setPayments]         = useState([]);

  // ── Final Payment State ──
  const [finalPayments, setFinalPayments]       = useState([]);
  const [finalPaymentDate, setFinalPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [finalSaving, setFinalSaving]           = useState(false);

  // ── Modal state ──
  const [showModal, setShowModal]                             = useState(false);
  const [codeSearchResults, setCodeSearchResults]             = useState([]);
  const [showCodeDropdown, setShowCodeDropdown]               = useState(false);
  const [codeStatus, setCodeStatus]                           = useState(null);
  const [searchMode, setSearchMode]                           = useState(null);
  const codeSearchTimer                                       = useRef(null);
  const [brandSearchResults, setBrandSearchResults]           = useState([]);
  const [showBrandDropdown, setShowBrandDropdown]             = useState(false);
  const brandSearchTimer                                      = useRef(null);
  const [materialSearchResults, setMaterialSearchResults]     = useState([]);
  const [showMaterialDropdown, setShowMaterialDropdown]       = useState(false);
  const materialSearchTimer                                   = useRef(null);
  const [shapeSearchResults, setShapeSearchResults]           = useState([]);
  const [showShapeDropdown, setShowShapeDropdown]             = useState(false);
  const shapeSearchTimer                                      = useRef(null);
  const [lensTypeSearchResults, setLensTypeSearchResults]     = useState([]);
  const [showLensTypeDropdown, setShowLensTypeDropdown]       = useState(false);
  const lensTypeSearchTimer                                   = useRef(null);
  const [indexSearchResults, setIndexSearchResults]           = useState([]);
  const [showIndexDropdown, setShowIndexDropdown]             = useState(false);
  const indexSearchTimer                                      = useRef(null);
  const [nextInvoiceId, setNextInvoiceId]                     = useState(null);
  const [editingIndex, setEditingIndex]                       = useState(null);
const [pendingNewProducts, setPendingNewProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    product_type: 'Frame', name: '', product_code: '', brand: '', model_name: '',
    color: '', size: '', material: '', shape: '', lens_type: '', volume: '',
    product_notes: '', purchase_price: '', rate: '', item_refer_id: 0, item_refer_name: '',
    disc_per: '', disc_amt: '', sale_price: '', qty: 1, barcode: '',
    product_id: null, refractive_index: ''
  });

  const [itemRx, setItemRx]                       = useState({ ...EMPTY_RX });
  const [showLensTypePopup, setShowLensTypePopup] = useState(false);
  const [selectedLensTypes, setSelectedLensTypes] = useState([]);

  // ── Derived totals ──
  const grandTotal      = items.reduce((s, i) => s + Number(i.sale_price) * Number(i.qty), 0);
  const totalPaid       = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balanceDue      = grandTotal - totalPaid;
  const finalTotalPaid  = finalPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const finalBalanceDue = grandTotal - totalPaid - finalTotalPaid;
  const originalBalanceDue = grandTotal - totalPaid;
  const netBalanceDue   = balanceDue - finalTotalPaid;

  const generateBarcode = () => {
    const d = new Date().toISOString().split('T')[0].replace(/-/g, '');
    return `${d}${Math.floor(1000 + Math.random() * 9000)}`;
  };
// useEffect(() => {
//   const handleWheel = (e) => {
//     if (document.activeElement.type === 'number') {
//       document.activeElement.blur();
//     }
//   };
//   document.addEventListener('wheel', handleWheel, { passive: true });
//   return () => document.removeEventListener('wheel', handleWheel);
// }, []);
  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_accounts`).then(res => {
      const all = Array.isArray(res.data) ? res.data : [];
      setAccounts(all.filter(a => a.account_type === 'accounts'));
      setDoctors(all.filter(a => a.account_type === 'doctors'));
    });

    axios.get(`${API_BASE_URL}api?action=get_payment_modes`).then(res => {
      if (Array.isArray(res.data)) setPaymentModes(res.data);
    });

    if (!id) {
      axios.get(`${API_BASE_URL}api?action=get_next_invoice_id`).then(res => {
        setNextInvoiceId(res.data.next_id);
        setHeader(prev => ({ ...prev, invoice_number: prev.invoice_number || String(res.data.next_id) }));
      });
    }

    const handleOutside = (e) => {
      if (accRef.current && !accRef.current.contains(e.target)) setShowAccDrop(false);
    };
    document.addEventListener('mousedown', handleOutside);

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
        if (h.account_name) setAccSearch(`${h.account_name} (${h.bill_number || ''})`);
        setItems(i.map(item => ({ ...item, qty: Math.abs(item.quantity) })));
        if (Array.isArray(p)) setPayments(p);

        // Load existing final payment
        // if (h.final_payment_date) setFinalPaymentDate(h.final_payment_date);
        if ((parseFloat(h.final_cash) > 0 || parseFloat(h.final_online_cash) > 0) && h.final_payment_date) {
  setFinalPaymentDate(h.final_payment_date);
}
        if (parseFloat(h.final_cash) > 0 || parseFloat(h.final_online_cash) > 0) {
          const fp = [];
          if (parseFloat(h.final_cash) > 0)
            fp.push({ mode_id: 1, mode_name: 'Cash', mode_icon: '💵', amount: String(h.final_cash) });
          if (parseFloat(h.final_online_cash) > 0 && h.final_online_payment_mode)
            fp.push({ mode_id: 99, mode_name: h.final_online_payment_mode, mode_icon: '📱', amount: String(h.final_online_cash) });
          setFinalPayments(fp);
        }
      });
    }

    return () => document.removeEventListener('mousedown', handleOutside);
  }, [id]);

  const calculateAge = (dobString) => {
    if (!dobString) return "";
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    return age > 0 ? age : 0;
  };

  const handlePriceChange = (field, value) => {
    if (value === '' || value === '-' || value === '.') {
      setProductForm(prev => ({ ...prev, [field]: value }));
      return;
    }
    setProductForm(prev => {
      const val = parseFloat(value) || 0;
      const currentRate = field === 'rate' ? val : parseFloat(prev.rate) || 0;
      let newRate = currentRate, newDiscPer = prev.disc_per, newDiscAmt = prev.disc_amt, newSalePrice = prev.sale_price;
      if (field === 'rate') {
        newRate = val;
        newDiscAmt = (newRate * (parseFloat(prev.disc_per) || 0)) / 100;
        newSalePrice = newRate - newDiscAmt;
      } else if (field === 'disc_per') {
        newDiscPer = value;
        newDiscAmt = (newRate * (parseFloat(value) || 0)) / 100;
        newSalePrice = newRate - newDiscAmt;
      } else if (field === 'disc_amt') {
        newDiscAmt = value;
        newDiscPer = newRate > 0 ? ((parseFloat(value) || 0) / newRate) * 100 : 0;
        newSalePrice = newRate - (parseFloat(value) || 0);
      }
      return {
        ...prev, [field]: value,
        rate:       field === 'rate'     ? value : newRate,
        disc_per:   field === 'disc_per' ? value : (parseFloat(newDiscPer) || 0).toFixed(2),
        disc_amt:   field === 'disc_amt' ? value : (parseFloat(newDiscAmt) || 0).toFixed(2),
        sale_price: (parseFloat(newSalePrice) || 0).toFixed(2)
      };
    });
  };

  const handleUpdateHeader = (field, value) => {
    setHeader(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'date') updated.delivery_date = getNextDay(value);
      if (field === 'date_of_birth') updated.age = calculateAge(value);
      return updated;
    });
  };

  const toggleLensTypeOption = (option) => {
    setSelectedLensTypes(prev => {
      const updated = prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option];
      setProductForm(pf => ({ ...pf, lens_type: updated.join(', ') }));
      return updated;
    });
  };

  // ── Original payment helpers ──
  const addPaymentMode = (mode) => {
    if (payments.find(p => p.mode_id === mode.id)) return;
    setPayments([...payments, { mode_id: mode.id, mode_name: mode.name, mode_icon: mode.icon, amount: '' }]);
  };
  const updatePaymentAmount = (modeId, val) =>
    setPayments(payments.map(p => p.mode_id === modeId ? { ...p, amount: val } : p));
  const removePayment = (modeId) =>
    setPayments(payments.filter(p => p.mode_id !== modeId));
  const fillBalance = (modeId) => {
    const otherPaid = payments.filter(p => p.mode_id !== modeId).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const remaining = Math.max(0, grandTotal - otherPaid);
    setPayments(payments.map(p => p.mode_id === modeId ? { ...p, amount: remaining.toFixed(2) } : p));
  };

  // ── Final payment helpers ──
  const addFinalPaymentMode = (mode) => {
    if (finalPayments.find(p => p.mode_id === mode.id)) return;
    setFinalPayments([...finalPayments, { mode_id: mode.id, mode_name: mode.name, mode_icon: mode.icon, amount: '' }]);
  };
  const updateFinalPaymentAmount = (modeId, val) =>
    setFinalPayments(finalPayments.map(p => p.mode_id === modeId ? { ...p, amount: val } : p));
  const removeFinalPayment = (modeId) =>
    setFinalPayments(finalPayments.filter(p => p.mode_id !== modeId));
  const fillFinalBalance = (modeId) => {
    const otherFinal = finalPayments.filter(p => p.mode_id !== modeId).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const remaining = Math.max(0, grandTotal - totalPaid - otherFinal);
    setFinalPayments(finalPayments.map(p => p.mode_id === modeId ? { ...p, amount: remaining.toFixed(2) } : p));
  };

  // ── handleSave — single action, includes final payments ──
const handleSave = async () => {
  if (items.length === 0) return alert("Add items first");
  if (payments.length === 0) return alert("Add at least one payment mode");

  try {
    let finalItems = [...items];

    // ── If there are new (unsaved) products, save them all at once ──
    if (pendingNewProducts.length > 0) {
      const batchRes = await axios.post(`${API_BASE_URL}api?action=save_product_with_purchase`, {
        date:  header.date,
        items: pendingNewProducts   // array — matches new PHP
      });

      if (batchRes.data.status !== 'success') {
        alert("Failed to save new products: " + batchRes.data.message);
        return;
      }

      // Replace temp pending items with real product_ids from the response
      const savedItems = batchRes.data.saved_items || [];

      finalItems = items.map(item => {
        if (!item._isPending) return item;

        // Match by product_code to get the real product_id
        const match = savedItems.find(s => s.product_code === item.product_code);
        if (match) {
          return {
            ...item,
            product_id: match.product_id,
            id:         match.product_id,
            _isPending: undefined   // clean up flag
          };
        }
        return item;
      });

      setPendingNewProducts([]);   // clear the batch
    }

    // ── Now save the sale with real product_ids ──
    const res = await axios.post(`${API_BASE_URL}api?action=add_sale`, {
      header: {
        ...header,
        id,
        total_amount:   grandTotal,
        paid_amount:    totalPaid,
        balance_amount: balanceDue
      },
      items:               finalItems,
      payments,
      final_payments:      finalPayments,
      final_payment_date:  finalPaymentDate
    });

    if (res.data.status === 'success') {
      alert(res.data.message);
      navigate('/detailed-sales-report');
    } else {
      alert("Error: " + res.data.message);
    }

  } catch (err) {
    alert("Failed to save order.");
  }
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
    setCodeStatus(null); setSearchMode(null);
    clearTimeout(codeSearchTimer.current);
    if (val.length < 2) { setShowCodeDropdown(false); setCodeSearchResults([]); return; }
    codeSearchTimer.current = setTimeout(async () => {
      try {
        const isBarcode = looksLikeBarcode(val);
        setSearchMode(isBarcode ? 'barcode' : 'code');
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}&search_barcode=1`);
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCodeSearchResults(res.data); setShowCodeDropdown(true);
          if (isBarcode) {
            const exactMatch = res.data.find(p => String(p.barcode).trim() === val.trim());
            if (exactMatch) { selectCodeSuggestion(exactMatch); return; }
          }
        } else { setCodeSearchResults([]); setShowCodeDropdown(false); setCodeStatus('not_found'); }
      } catch (err) { console.error(err); }
    }, 400);
  };

  const selectCodeSuggestion = (p) => {
    setProductForm(prev => ({
      product_type: p.product_type || 'Frame', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null,
      item_refer_id: prev.item_refer_id || 0, item_refer_name: prev.item_refer_name || ''
    }));
    setCodeStatus('found'); setShowCodeDropdown(false);
  };

  const handleIndexSearch = (val) => {
    setProductForm(prev => ({ ...prev, refractive_index: val }));
    clearTimeout(indexSearchTimer.current);
    if (val.length < 1) { setShowIndexDropdown(false); setIndexSearchResults([]); return; }
    indexSearchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}`);
        if (Array.isArray(res.data) && res.data.length > 0) { setIndexSearchResults(res.data); setShowIndexDropdown(true); }
        else { setIndexSearchResults([]); setShowIndexDropdown(false); }
      } catch (err) { console.error(err); }
    }, 350);
  };

  const selectIndexSuggestion = (p) => {
    setProductForm({
      product_type: p.product_type || 'Lens', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      rate: p.rate || p.sale_price || '', disc_per: p.disc_per || '', disc_amt: p.disc_amt || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null
    });
    setCodeStatus('found'); setShowIndexDropdown(false);
  };

  const handleBrandSearch = (val) => {
    setProductForm(prev => ({ ...prev, brand: val }));
    clearTimeout(brandSearchTimer.current);
    if (val.length < 2) { setShowBrandDropdown(false); setBrandSearchResults([]); return; }
    brandSearchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}`);
        if (Array.isArray(res.data) && res.data.length > 0) { setBrandSearchResults(res.data); setShowBrandDropdown(true); }
        else { setBrandSearchResults([]); setShowBrandDropdown(false); }
      } catch (err) { console.error(err); }
    }, 350);
  };

  const selectBrandSuggestion = (p) => {
    setProductForm({
      product_type: p.product_type || 'Frame', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      rate: p.rate || p.sale_price || '', disc_per: p.disc_per || '', disc_amt: p.disc_amt || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null
    });
    setCodeStatus('found'); setShowBrandDropdown(false);
  };

  const handleMaterialSearch = (val) => {
    setProductForm(prev => ({ ...prev, material: val }));
    clearTimeout(materialSearchTimer.current);
    if (val.length < 2) { setShowMaterialDropdown(false); setMaterialSearchResults([]); return; }
    materialSearchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}`);
        if (Array.isArray(res.data) && res.data.length > 0) { setMaterialSearchResults(res.data); setShowMaterialDropdown(true); }
        else { setMaterialSearchResults([]); setShowMaterialDropdown(false); }
      } catch (err) { console.error(err); }
    }, 350);
  };

  const selectMaterialSuggestion = (p) => {
    setProductForm({
      product_type: p.product_type || 'Frame', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      rate: p.rate || p.sale_price || '', disc_per: p.disc_per || '', disc_amt: p.disc_amt || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null
    });
    setCodeStatus('found'); setShowMaterialDropdown(false);
  };

  const handleShapeSearch = (val) => {
    setProductForm(prev => ({ ...prev, shape: val }));
    clearTimeout(shapeSearchTimer.current);
    if (val.length < 2) { setShowShapeDropdown(false); setShapeSearchResults([]); return; }
    shapeSearchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}`);
        if (Array.isArray(res.data) && res.data.length > 0) { setShapeSearchResults(res.data); setShowShapeDropdown(true); }
        else { setShapeSearchResults([]); setShowShapeDropdown(false); }
      } catch (err) { console.error(err); }
    }, 350);
  };

  const selectShapeSuggestion = (p) => {
    setProductForm({
      product_type: p.product_type || 'Frame', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      rate: p.rate || p.sale_price || '', disc_per: p.disc_per || '', disc_amt: p.disc_amt || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null
    });
    setCodeStatus('found'); setShowShapeDropdown(false);
  };

  const handleLensTypeSearch = (val) => {
    setProductForm(prev => ({ ...prev, lens_type: val }));
    clearTimeout(lensTypeSearchTimer.current);
    if (val.length < 2) { setShowLensTypeDropdown(false); setLensTypeSearchResults([]); return; }
    lensTypeSearchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}api?action=search_products_master_by_purchase&q=${encodeURIComponent(val)}`);
        if (Array.isArray(res.data) && res.data.length > 0) { setLensTypeSearchResults(res.data); setShowLensTypeDropdown(true); }
        else { setLensTypeSearchResults([]); setShowLensTypeDropdown(false); }
      } catch (err) { console.error(err); }
    }, 350);
  };

  const selectLensTypeSuggestion = (p) => {
    setProductForm({
      product_type: p.product_type || 'Lens', name: p.name || '',
      product_code: p.product_code || '', brand: p.brand || '',
      model_name: p.model_name || '', color: p.color || '', size: p.size || '',
      material: p.material || '', shape: p.shape || '', lens_type: p.lens_type || '',
      volume: p.volume || '', product_notes: p.product_notes || '',
      purchase_price: p.purchase_price || '', sale_price: p.sale_price || '',
      rate: p.rate || p.sale_price || '', disc_per: p.disc_per || '', disc_amt: p.disc_amt || '',
      refractive_index: p.refractive_index || '', qty: 1,
      barcode: p.barcode || generateBarcode(), product_id: p.product_id || null
    });
    setCodeStatus('found'); setShowLensTypeDropdown(false);
  };

  const handleProductFormSubmit = async (e) => {
  e.preventDefault();
  try {
    const rxPayload = productForm.product_type === 'Lens' ? itemRx : {};
    const newItem = {
      ...productForm, ...rxPayload,
      id:          productForm.product_id,
      qty:         productForm.qty || 1,
      barcode:     productForm.barcode || generateBarcode(),
      refer_id:    productForm.item_refer_id   || 0,
      refer_name:  productForm.item_refer_name || ''
    };

    if (codeStatus === 'found' && productForm.product_id) {
      // ── Existing product — add directly, no API call needed ──
      if (editingIndex !== null) {
        const newItems = [...items];
        newItems[editingIndex] = newItem;
        setItems(newItems);
      } else {
        setItems(prev => [...prev, newItem]);
      }
      closeModal();

    } else {
      // ── New product — queue it for batch save ──
      const barcode = productForm.barcode || generateBarcode();
      const queuedItem = { ...productForm, ...rxPayload, barcode, qty: productForm.qty || 1 };

      // Add to pending batch (will be saved on handleSave)
      setPendingNewProducts(prev => [...prev, queuedItem]);

      // Also add to items list immediately so user sees it in the table
      // Use a temp negative ID to identify it as "pending"
      const tempId = -(Date.now());
      const displayItem = {
        ...newItem,
        barcode,
        product_id: tempId,  // temp — replaced after save
        id: tempId,
        _isPending: true      // flag for handleSave to know it needs saving
      };

      if (editingIndex !== null) {
        const newItems = [...items];
        newItems[editingIndex] = displayItem;
        setItems(newItems);
      } else {
        setItems(prev => [...prev, displayItem]);
      }
      closeModal();
    }
  } catch (err) {
    alert("Failed to add product");
  }
};


  const closeModal = () => {
    setShowModal(false); setCodeStatus(null); setSearchMode(null);
    setCodeSearchResults([]); setShowCodeDropdown(false);
    setBrandSearchResults([]); setShowBrandDropdown(false);
    setMaterialSearchResults([]); setShowMaterialDropdown(false);
    setShapeSearchResults([]); setShowShapeDropdown(false);
    setLensTypeSearchResults([]); setSelectedLensTypes([]);
    setShowLensTypePopup(false); setShowLensTypeDropdown(false);
    setIndexSearchResults([]); setShowIndexDropdown(false);
    setItemRx({ ...EMPTY_RX });
    setEditingIndex(null);
    setProductForm({
      product_type: 'Frame', name: '', product_code: '', brand: '', model_name: '',
      color: '', size: '', material: '', shape: '', lens_type: '', volume: '',
      product_notes: '', purchase_price: '', sale_price: '', qty: 1, barcode: '',
      refractive_index: '', product_id: null, item_refer_id: 0, item_refer_name: '',
      rate: '', disc_per: '', disc_amt: ''
    });
  };

  const editItem = (index) => {
    const item = items[index];
    const existingRx = {
      dv_re_sph: item.dv_re_sph || '', dv_re_cyl: item.dv_re_cyl || '', dv_re_axis: item.dv_re_axis || '', dv_re_pd: item.dv_re_pd || '', dv_re_va: item.dv_re_va || '',
      dv_le_sph: item.dv_le_sph || '', dv_le_cyl: item.dv_le_cyl || '', dv_le_axis: item.dv_le_axis || '', dv_le_pd: item.dv_le_pd || '', dv_le_va: item.dv_le_va || '',
      nv_re_sph: item.nv_re_sph || '', nv_re_cyl: item.nv_re_cyl || '', nv_re_axis: item.nv_re_axis || '', nv_re_pd: item.nv_re_pd || '', nv_re_va: item.nv_re_va || '',
      nv_le_sph: item.nv_le_sph || '', nv_le_cyl: item.nv_le_cyl || '', nv_le_axis: item.nv_le_axis || '', nv_le_pd: item.nv_le_pd || '', nv_le_va: item.nv_le_va || '',
      add_re_sph: item.add_re_sph || '', add_r_cyl: item.add_r_cyl || '', add_r_axis: item.add_r_axis || '', add_r_pd: item.add_r_pd || '', add_r_va: item.add_r_va || '',
      add_l_sph: item.add_l_sph || '', add_l_cyl: item.add_l_cyl || '', add_l_axis: item.add_l_axis || '', add_l_pd: item.add_l_pd || '', add_l_va: item.add_l_va || '',
      lens_type_note: item.lens_type_note || ''
    };
    setItemRx(existingRx);
    setProductForm({
      ...item, qty: item.qty || 1,
      product_id: item.product_id || item.id,
      item_refer_id: item.item_refer_id || item.refer_id || 0,
      item_refer_name: item.item_refer_name || item.refer_name || ''
    });
    if (item.lens_type) {
      const parts = item.lens_type.split(',').map(s => s.trim()).filter(Boolean);
      setSelectedLensTypes(parts);
    } else setSelectedLensTypes([]);
    setEditingIndex(index);
    setCodeStatus('found');
    setShowModal(true);
  };

  const filteredAccounts = accounts.filter(a =>
    a.name.toLowerCase().includes(accSearch.toLowerCase()) || (a.mobile || '').includes(accSearch)
  );

  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-green-600 min-h-screen">

      {/* Page Title */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold uppercase text-green-700">
            {id ? 'Edit Sale Order' : 'New Sale Order'}
          </h2>
          {/* <div className="flex items-center gap-1 bg-slate-800 rounded overflow-hidden">
            <span className="text-white text-xs font-bold px-2 border-r border-slate-600">INV-#</span>
            <input
              className="bg-slate-800 text-yellow-300 font-mono font-black text-sm px-2 py-1 outline-none w-24 text-center"
              value={header.invoice_number || id || nextInvoiceId || ''}
              onChange={e => handleUpdateHeader('invoice_number', e.target.value)}
              onFocus={e => e.target.select()}
              placeholder={String(id || nextInvoiceId || '...')}
              title="Invoice Number (editable)"
            />
          </div> */}
          <div className="flex items-center gap-1 bg-slate-800 rounded overflow-hidden">
  <span className="text-white text-xs font-bold px-2 border-r border-slate-600">INV-#</span>
  <span
    className="text-yellow-300 font-mono font-black text-sm px-3 py-1 select-all cursor-default"
    title="Invoice Number (auto-generated, read-only)"
  >
    {header.invoice_number || id || nextInvoiceId || '...'}
  </span>
</div>
        </div>
        {id && <button onClick={() => navigate('/sales-report')} className="text-red-500 font-bold">Cancel</button>}
      </div>

      {/* Header Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 bg-slate-50 p-4 rounded border text-left">
        <div>
          <label className="text-[10px] font-bold uppercase text-blue-600">Sale Date</label>
          <input type="date" className="w-full border p-2 rounded text-xs font-bold outline-none"
            style={{ backgroundColor: "#c3c6fe", color: "#000", WebkitTextFillColor: "#000" }}
            value={header.date} onChange={e => handleUpdateHeader('date', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-orange-600">Delivery Date</label>
          <input type="date" className="w-full border p-2 rounded text-xs font-bold outline-none focus:border-orange-400"
            style={{ backgroundColor: "#c3c6fe", color: "#000", WebkitTextFillColor: "#000" }}
            value={header.delivery_date || ''} onChange={e => handleUpdateHeader('delivery_date', e.target.value)} />
        </div>
        <div ref={accRef} className="relative">
          <label className="text-[10px] font-bold uppercase text-black">2. Customer Name</label>
          <input className="w-full border p-2 rounded text-xs text-black bg-white font-bold outline-none focus:border-blue-500"
            placeholder="Search name or mobile..."
            value={accSearch}
            onChange={e => {
              setAccSearch(e.target.value); setShowAccDrop(true);
              if (!e.target.value) setHeader(prev => ({ ...prev, account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '', age: '' }));
            }}
            onFocus={() => setShowAccDrop(true)} />
          {showAccDrop && (
            <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded shadow-xl max-h-52 overflow-y-auto">
              <div onMouseDown={() => { setAccSearch(''); setHeader(prev => ({ ...prev, account_id: 0, account_name: '', mobile: '', gst_number: '', address: '', date_of_birth: '', age: '' })); setShowAccDrop(false); }}
                className="px-3 py-2 text-xs cursor-pointer hover:bg-slate-100 border-b font-bold text-slate-500 italic">
                -- NEW / MANUAL --
              </div>
              {filteredAccounts.length > 0 ? filteredAccounts.map(a => (
                <div key={a.id} onMouseDown={() => {
                  setHeader(prev => ({ ...prev, account_id: a.id, account_name: a.name, mobile: a.mobile, gst_number: a.gst_number || '', address: a.address || '', date_of_birth: a.date_of_birth || '', age: a.age || '' }));
                  setAccSearch(`${a.name} (${a.mobile})`); setShowAccDrop(false);
                }} className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0">
                  <span className="font-bold uppercase text-slate-800">{a.name}</span>
                  <span className="text-slate-400 ml-2 font-mono">{a.mobile}</span>
                </div>
              )) : <div className="px-3 py-3 text-xs text-slate-400 italic text-center">No accounts found</div>}
            </div>
          )}
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">3. Edit Name</label>
          <input className="w-full border p-2 rounded text-xs text-black uppercase font-bold outline-none"
            value={header.account_name} onChange={e => handleUpdateHeader('account_name', e.target.value)} onFocus={handleFocus} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">4. Mobile No</label>
          <input className="w-full border p-2 rounded text-xs text-black outline-none"
            value={header.mobile} onChange={e => handleUpdateHeader('mobile', e.target.value)} onFocus={handleFocus} />
        </div>
        <input type="hidden" value={header.gst_number || ''} />
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Date of Birth</label>
          <input type="date" className="w-full border p-2 rounded text-xs text-black outline-none"
            value={header.date_of_birth} onChange={e => handleUpdateHeader('date_of_birth', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-blue-600">Age</label>
          <input type="number" className="w-full border p-2 rounded text-xs text-black font-bold outline-none focus:border-blue-400"
            placeholder="Years" value={header.age} onChange={e => handleUpdateHeader('age', e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500">Customer Address</label>
          <input className="w-full border p-2 rounded text-xs text-black outline-none"
            value={header.address} onChange={e => handleUpdateHeader('address', e.target.value)} />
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
            <tr><td colSpan="6" className="p-6 text-center text-slate-400 italic text-xs">No items added. Click "+ Add / Search Product" to begin.</td></tr>
          )}
          {items.map((item, idx) => (
            <tr key={idx} className="border-b hover:bg-slate-50 transition">
              <td className="p-3">
                <div className="font-bold uppercase text-blue-700">{item.name}</div>
                <div className="text-[9px] text-slate-400">[{item.product_code}] | {item.brand}</div>
                {item.product_type === 'Lens' && (item.dv_re_sph || item.dv_le_sph) && (
                  <div className="mt-1 text-[9px] text-purple-600 font-bold bg-purple-50 rounded px-1 py-0.5 inline-block">
                    Rx: RE {item.dv_re_sph || '–'}/{item.dv_re_cyl || '–'}/{item.dv_re_axis || '–'} &nbsp;|&nbsp;
                    LE {item.dv_le_sph || '–'}/{item.dv_le_cyl || '–'}/{item.dv_le_axis || '–'}
                  </div>
                )}
              </td>
              <td className="p-3 font-mono text-slate-500 font-bold text-[10px]">{item.barcode}</td>
              <td className="p-3 text-right">
                <input type="number" className="border p-1 w-20 text-right font-bold rounded outline-none text-black"
                  value={item.sale_price} onFocus={handleFocus} onChange={e => updateItem(idx, 'sale_price', e.target.value)} />
              </td>
              <td className="p-3 text-center">
                <input type="number" className="border p-1 w-12 text-center rounded outline-none text-black"
                  value={item.qty} onFocus={handleFocus} onChange={e => updateItem(idx, 'qty', e.target.value)} />
              </td>
              <td className="p-3 text-right font-black text-slate-700 text-sm">
                ₹{(Number(item.sale_price) * Number(item.qty)).toFixed(2)}
              </td>
              <td className="p-3 text-center flex gap-2 justify-center">
                <button onClick={() => editItem(idx)} className="text-blue-500 font-bold hover:scale-125 transition" title="Edit Item">📝</button>
                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-500 font-bold hover:scale-125 transition">✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mb-3 flex justify-start">
        <button onClick={() => { setEditingIndex(null); setShowModal(true); }}
          className="bg-blue-600 text-white px-6 py-2.5 rounded font-bold shadow uppercase text-xs hover:bg-blue-700 transition">
          + Add / Search Product
        </button>
      </div>

      {/* ── ORIGINAL PAYMENT SECTION ── */}
      <div className="mb-4 bg-slate-50 border rounded overflow-hidden">
        <div className="bg-slate-800 text-white text-[11px] font-black p-2 uppercase tracking-widest flex justify-between items-center">
          <span>💳 Payment Collection</span>
          <span className="text-green-300 text-sm font-black">Total: ₹{grandTotal.toFixed(2)}</span>
        </div>
        <div className="p-3 border-b bg-white">
          <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Add Payment Mode:</p>
          <div className="flex flex-wrap gap-2">
            {paymentModes.map(mode => {
              const already = payments.some(p => p.mode_id === mode.id);
              return (
                <button key={mode.id} type="button" onClick={() => addPaymentMode(mode)} disabled={already}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-bold border transition
                    ${already ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700'}`}>
                  <span>{mode.icon}</span><span>{mode.name}</span>{already && <span className="text-green-600">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
        {payments.length > 0 && (
          <div className="p-3 space-y-2">
            {payments.map(pmt => (
              <div key={pmt.mode_id} className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 w-36 shrink-0">
                  <span className="text-lg">{pmt.mode_icon}</span>
                  <span className="text-xs font-bold text-slate-700">{pmt.mode_name}</span>
                </div>
                <div className="flex items-center border-2 border-slate-300 rounded overflow-hidden flex-1 focus-within:border-green-500 transition">
                  <span className="px-2 text-xs font-bold text-slate-500 bg-slate-100 border-r border-slate-300 h-full flex items-center">₹</span>
                  <input type="number" className="flex-1 p-2 text-sm font-black outline-none bg-white text-black" placeholder="0.00"
                    value={pmt.amount} onFocus={handleFocus} onChange={e => updatePaymentAmount(pmt.mode_id, e.target.value)}    onWheel={e => e.target.blur()} />
                </div>
                <button type="button" onClick={() => fillBalance(pmt.mode_id)}
                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 whitespace-nowrap px-2 py-1 border border-blue-300 rounded hover:bg-blue-50 transition">
                  Fill ₹{Math.max(0, grandTotal - payments.filter(p => p.mode_id !== pmt.mode_id).reduce((s, p) => s + (Number(p.amount) || 0), 0)).toFixed(2)}
                </button>
                <button type="button" onClick={() => removePayment(pmt.mode_id)}
                  className="text-red-400 hover:text-red-600 font-bold text-lg leading-none">✕</button>
              </div>
            ))}
          </div>
        )}
        {payments.length > 0 && (
          <div className="px-3 pb-3 pt-1 border-t border-dashed border-slate-200 flex gap-6 text-xs font-bold">
            <div className="text-green-700">Paid: <span className="text-base font-black">₹{totalPaid.toFixed(2)}</span></div>
            {balanceDue < 0 && <div className="text-[10px] text-orange-400 font-normal self-center">Return ₹{Math.abs(balanceDue).toFixed(2)} change to customer</div>}
          </div>
        )}
        {payments.length === 0 && <div className="p-4 text-center text-slate-400 text-xs italic">Click a payment mode above to add it</div>}
      </div>
      
      {id && (
  <>
    {/* ── FINAL / SETTLEMENT PAYMENT SECTION ── always visible ── */}
    <div className="mb-4 bg-amber-50 border-2 border-amber-400 rounded overflow-hidden">
      
      <div className="bg-amber-600 text-white text-[11px] font-black p-2 uppercase tracking-widest flex justify-between items-center flex-wrap gap-2">
        <span>🏁 Final / Settlement Payment Collection</span>

        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="text-amber-200">
            Original Paid:
            <span className="font-black text-white">
              ₹{totalPaid.toFixed(2)}
            </span>
          </span>

          {originalBalanceDue > 0.005 ? (
            <span className="bg-red-600 text-white px-2 py-0.5 rounded font-black">
              Balance Due: ₹{originalBalanceDue.toFixed(2)}
            </span>
          ) : (
            <span className="bg-green-600 text-white px-2 py-0.5 rounded font-black">
              ✅ Already Fully Paid
            </span>
          )}
        </div>
      </div>

      {/* DATE SECTION */}
      <div className="p-3 border-b border-amber-300 bg-amber-100 flex items-center gap-4 flex-wrap">
        
        <div>
          <label className="text-[10px] font-black uppercase text-amber-800 block mb-1">
            📅 Final Payment Date
          </label>

          <input
            type="date"
            className="border-2 border-amber-400 p-2 rounded text-xs font-bold outline-none focus:border-amber-600 bg-white text-black"
            style={{ color: '#000', WebkitTextFillColor: '#000' }}
            value={finalPaymentDate}
            onChange={e => setFinalPaymentDate(e.target.value)}
          />
        </div>

        <div className="text-[10px] text-amber-700 font-bold self-end pb-2">
          Record the exact date when the remaining balance was collected from the customer.
        </div>
      </div>

      {/* ADD PAYMENT MODES */}
      <div className="p-3 border-b border-amber-200 bg-white">
        
        <p className="text-[10px] font-bold text-amber-700 uppercase mb-2">
          Add Final Payment Mode:
        </p>

        <div className="flex flex-wrap gap-2">
          {paymentModes.map(mode => {

            const already = finalPayments.some(
              p => p.mode_id === mode.id
            );

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => addFinalPaymentMode(mode)}
                disabled={already}
                className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-bold border transition
                  ${
                    already
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-50 hover:border-amber-500 hover:text-amber-800'
                  }`}
              >
                <span>{mode.icon}</span>
                <span>{mode.name}</span>

                {already && (
                  <span className="text-green-600">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* PAYMENT INPUTS */}
      {finalPayments.length > 0 && (
        <div className="p-3 space-y-2 bg-white">

          {finalPayments.map(pmt => (

            <div
              key={pmt.mode_id}
              className="flex items-center gap-3"
            >

              {/* MODE */}
              <div className="flex items-center gap-1.5 w-36 shrink-0">
                <span className="text-lg">{pmt.mode_icon}</span>

                <span className="text-xs font-bold text-slate-700">
                  {pmt.mode_name}
                </span>
              </div>

              {/* AMOUNT */}
              <div className="flex items-center border-2 border-amber-300 rounded overflow-hidden flex-1 focus-within:border-amber-500 transition">
                
                <span className="px-2 text-xs font-bold text-amber-600 bg-amber-50 border-r border-amber-300 h-full flex items-center">
                  ₹
                </span>

                <input
                  type="number"
                  className="flex-1 p-2 text-sm font-black outline-none bg-white text-black"
                  placeholder="0.00"
                  value={pmt.amount}
                  onFocus={handleFocus}
                  onChange={e =>
                    updateFinalPaymentAmount(
                      pmt.mode_id,
                      e.target.value
                    )
                  }
                  onWheel={e => e.target.blur()}
                />
              </div>

              {/* FILL BUTTON */}
              <button
                type="button"
                onClick={() => fillFinalBalance(pmt.mode_id)}
                className="text-[10px] font-bold text-amber-700 hover:text-amber-900 whitespace-nowrap px-2 py-1 border border-amber-400 rounded hover:bg-amber-50 transition"
              >
                Fill ₹
                {Math.max(
                  0,
                  grandTotal -
                    totalPaid -
                    finalPayments
                      .filter(p => p.mode_id !== pmt.mode_id)
                      .reduce(
                        (s, p) => s + (Number(p.amount) || 0),
                        0
                      )
                ).toFixed(2)}
              </button>

              {/* REMOVE */}
              <button
                type="button"
                onClick={() => removeFinalPayment(pmt.mode_id)}
                className="text-red-400 hover:text-red-600 font-bold text-lg leading-none"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUMMARY */}
      {finalPayments.length > 0 && (
        <div className="px-3 pb-3 pt-1 border-t border-dashed border-amber-200 flex gap-6 text-xs font-bold bg-white flex-wrap">

          <div className="text-amber-700">
            Final Collected:
            <span className="text-base font-black">
              ₹{finalTotalPaid.toFixed(2)}
            </span>
          </div>

          <div
            className={
              finalBalanceDue > 0.005
                ? 'text-red-600'
                : finalBalanceDue < -0.005
                ? 'text-orange-500'
                : 'text-green-600'
            }
          >
            {finalBalanceDue > 0.005
              ? 'Still Remaining:'
              : finalBalanceDue < -0.005
              ? 'Over-collected:'
              : '✅ Fully Settled:'}

            <span className="text-base font-black ml-1">
              ₹{Math.abs(finalBalanceDue).toFixed(2)}
            </span>
          </div>

          {finalBalanceDue < -0.005 && (
            <div className="text-[10px] text-orange-400 font-normal self-center">
              Return ₹{Math.abs(finalBalanceDue).toFixed(2)} change to customer
            </div>
          )}
        </div>
      )}

      {/* EMPTY STATE */}
      {finalPayments.length === 0 && (
        <div className="p-4 text-center text-amber-500 text-xs italic bg-white">
          Click a payment mode above to record the final/balance payment
          (optional — saved with main sale)
        </div>
      )}
    </div>
  </>
)}

      {/* Bottom bar */}
      <div className="flex justify-between items-center bg-slate-50 p-4 border rounded">
        <div className="text-right">
          <p className="text-2xl font-black text-green-700 uppercase leading-none">
            Total: ₹{grandTotal.toFixed(2)}
          </p>
          {payments.length > 0 && (
            <>
              <p className="text-xs font-bold mt-0.5 text-green-600">
                Paid: ₹{totalPaid.toFixed(2)}
              </p>
              {finalTotalPaid > 0 && (
                <p className="text-xs font-bold mt-0.5 text-amber-600">
                  Final Collected: ₹{finalTotalPaid.toFixed(2)}
                </p>
              )}
              <p className={`text-xs font-bold mt-0.5 ${netBalanceDue > 0.005 ? 'text-red-500' : 'text-green-600'}`}>
                {netBalanceDue > 0.005
                  ? `Balance Due: ₹${netBalanceDue.toFixed(2)}`
                  : `✅ Fully Paid: ₹${grandTotal.toFixed(2)}`}
              </p>
            </>
          )}
          <button onClick={handleSave}
            className="mt-2 bg-green-600 text-white px-10 py-3 rounded font-black shadow-lg uppercase transition-all active:scale-95 hover:bg-green-700">
            {id ? 'Update Sale' : 'Complete Sale'}
          </button>
        </div>
      </div>

      {/* ===== PRODUCT MODAL ===== */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[100] p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl shadow-2xl max-h-[90vh] flex flex-col">
            <div className="p-3 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-black text-slate-800 text-sm uppercase">Add / Search Product</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Type <span className="font-bold text-blue-600">product code</span> or scan/type a <span className="font-bold text-purple-600">barcode</span> to auto-fill — or fill manually to add new
                </p>
              </div>
              <button type="button" onClick={closeModal} className="text-slate-400 text-xl font-bold hover:text-slate-600">&times;</button>
            </div>

            <form onSubmit={handleProductFormSubmit} className="overflow-y-auto">
              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-3 border-t border-dashed border-slate-200" />

                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Product Category</label>
                  <select className="border p-2 rounded text-black text-xs bg-slate-50 font-bold"
                    value={productForm.product_type}
                    onChange={e => setProductForm({ ...productForm, product_type: e.target.value })}>
                    <option value="Frame">Frame</option>
                    <option value="Lens">Lens</option>
                    <option value="Contact Lens">Contact Lens</option>
                    <option value="Sunglasses">Sunglasses</option>
                    <option value="Solutions">Solutions</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-bold uppercase mb-1"
                    style={{ color: searchMode === 'barcode' ? '#7c3aed' : '#2563eb' }}>
                    {searchMode === 'barcode' ? '🔖 Barcode Search' : '🔍 Product Code'}
                    <span className="ml-1 normal-case font-normal text-slate-400">
                      {searchMode === 'barcode' ? '● barcode detected' : '● code / barcode'}
                    </span>
                  </label>
                  <div className="relative">
                    <input autoFocus required
                      className={`w-full border-2 p-2 rounded text-black text-xs font-mono font-bold uppercase outline-none transition
                        ${codeStatus === 'found' ? 'border-green-500 bg-green-50' : ''}
                        ${codeStatus === 'not_found' ? 'border-orange-400 bg-orange-50' : ''}
                        ${codeStatus === null && searchMode === 'barcode' ? 'border-purple-400 bg-purple-50' : ''}
                        ${codeStatus === null && searchMode !== 'barcode' ? 'border-blue-400 bg-blue-50' : ''}`}
                      placeholder="Type product code or scan barcode..."
                      value={productForm.product_code}
                      onChange={e => handleProductCodeChange(e.target.value)}
                      onBlur={() => setTimeout(() => setShowCodeDropdown(false), 200)}
                      autoComplete="off" />
                    {showCodeDropdown && codeSearchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                        {codeSearchResults.map((p, i) => (
                          <div key={i} onMouseDown={() => selectCodeSuggestion(p)}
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
                        ✅ Found in purchase records{searchMode === 'barcode' && <span className="ml-1 text-purple-600">(via barcode)</span>}
                      </div>
                    )}
                    {codeStatus === 'not_found' && (
                      <div className="text-orange-500 font-bold text-[10px] mt-0.5">⚠️ New product — fill details below</div>
                    )}
                  </div>
                </div>

                {productForm.product_type !== 'Lens' ? (
                  <div className="md:col-span-2 flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Display Name</label>
                    <input required className="border p-2 rounded text-black text-xs font-bold uppercase"
                      placeholder="e.g. RAY-BAN AVIATOR GOLD 58"
                      value={productForm.name}
                      onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
                  </div>
                ) : (
                  <input type="hidden" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
                )}

                {productForm.product_type !== 'Lens' ? (
                  <div className="flex flex-col relative">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Brand <span className="ml-1 normal-case font-normal text-blue-400">● type to search</span>
                    </label>
                    <input className="border-2 border-slate-300 p-2 rounded text-black text-xs font-bold uppercase outline-none focus:border-blue-500 transition"
                      placeholder="Type brand to search..." value={productForm.brand}
                      onChange={e => handleBrandSearch(e.target.value)}
                      onBlur={() => setTimeout(() => setShowBrandDropdown(false), 200)} autoComplete="off" />
                    {showBrandDropdown && brandSearchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                        {brandSearchResults.map((p, i) => (
                          <div key={i} onMouseDown={() => selectBrandSuggestion(p)}
                            className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0 flex justify-between items-center">
                            <div>
                              <span className="font-bold text-blue-700 uppercase">{p.brand}</span>
                              <span className="text-slate-700 font-bold ml-2 uppercase">{p.name}</span>
                            </div>
                            <div className="text-right text-[10px] text-slate-400 shrink-0 ml-2">
                              <div className="text-green-600 font-bold">MRP ₹{p.sale_price}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold uppercase text-red-600 mb-1">Referred By (Doctor)</label>
                    <select className="border-2 border-red-200 p-2 rounded text-xs bg-white font-bold text-red-700 outline-none focus:border-red-400 transition"
                      value={productForm.item_refer_id || 0}
                      onChange={e => {
                        const selected = doctors.find(d => parseInt(d.id) === parseInt(e.target.value));
                        setProductForm(prev => ({ ...prev, item_refer_id: selected ? selected.id : 0, item_refer_name: selected ? selected.name : '' }));
                      }}>
                      <option value="0">-- SELF / DIRECT --</option>
                      {doctors.map(d => <option key={d.id} value={d.id}>DR. {d.name.toUpperCase()}</option>)}
                    </select>
                  </div>
                )}

                <input type="hidden" value={productForm.model_name} />
                <input type="hidden" value={productForm.color} />
                <input type="hidden" value={productForm.size} />
                <input type="hidden" value={productForm.purchase_price} />

                <div className="grid grid-cols-3 gap-2 md:col-span-3 mt-2">
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold  text-blue-600 uppercase mb-1">Rate ₹</label>
                    <input type="text" inputMode="decimal"
                      className="border p-2 rounded text-xs text-black font-bold bg-blue-50 outline-none focus:border-blue-500"
                      value={productForm.rate} onFocus={e => e.target.select()} onChange={e => handlePriceChange('rate', e.target.value)} />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-orange-600 uppercase mb-1">Disc %</label>
                    <input type="text" inputMode="decimal"
                      className="border p-2 rounded text-black text-xs font-bold outline-none focus:border-orange-500"
                      value={productForm.disc_per} onFocus={e => e.target.select()} onChange={e => handlePriceChange('disc_per', e.target.value)} />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-orange-600 uppercase mb-1">Disc Amt ₹</label>
                    <input type="text" inputMode="decimal"
                      className="border p-2 rounded text-black text-xs font-bold outline-none focus:border-orange-500"
                      value={productForm.disc_amt} onFocus={e => e.target.select()} onChange={e => handlePriceChange('disc_amt', e.target.value)} />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-green-600 uppercase mb-1">Final Sale Price ₹</label>
                  <input type="number" readOnly className="border p-2 rounded text-xs font-black bg-green-50 text-green-700" value={productForm.sale_price} />
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Qty</label>
                  <input type="number" className="border p-2 rounded text-black text-xs font-bold text-center"
                    value={productForm.qty} onChange={e => setProductForm({ ...productForm, qty: e.target.value })} />
                </div>

                <div className="md:col-span-2 flex flex-col hidden">
                  <div className="flex gap-2">
                    <input className="border p-2 rounded text-xs font-mono flex-1" value={productForm.barcode}
                      onChange={e => setProductForm({ ...productForm, barcode: e.target.value })} placeholder="Auto-generated if empty" />
                    <button type="button" onClick={() => setProductForm({ ...productForm, barcode: generateBarcode() })}
                      className="bg-slate-200 hover:bg-slate-300 px-3 rounded text-xs transition">🔄</button>
                  </div>
                </div>

                {(productForm.product_type === 'Frame' || productForm.product_type === 'Sunglasses') && (
                  <>
                    <div className="flex flex-col relative">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Material <span className="ml-1 normal-case font-normal text-black text-blue-400">● type to search</span>
                      </label>
                      <input className="border-2 border-slate-300 p-2 rounded text-black text-xs font-bold uppercase outline-none focus:border-blue-500 transition"
                        placeholder="Type material..." value={productForm.material}
                        onChange={e => handleMaterialSearch(e.target.value)}
                        onBlur={() => setTimeout(() => setShowMaterialDropdown(false), 200)} autoComplete="off" />
                      {showMaterialDropdown && materialSearchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                          {materialSearchResults.map((p, i) => (
                            <div key={i} onMouseDown={() => selectMaterialSuggestion(p)}
                              className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0">
                              <span className="font-bold text-purple-700 uppercase">{p.material}</span>
                              <span className="text-slate-700 font-bold ml-2 uppercase">{p.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col relative">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Shape <span className="ml-1 normal-case font-normal text-blue-400">● type to search</span>
                      </label>
                      <input className="border-2 border-slate-300 p-2 rounded text-black text-xs font-bold uppercase outline-none focus:border-blue-500 transition"
                        placeholder="Type shape..." value={productForm.shape}
                        onChange={e => handleShapeSearch(e.target.value)}
                        onBlur={() => setTimeout(() => setShowShapeDropdown(false), 200)} autoComplete="off" />
                      {showShapeDropdown && shapeSearchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                          {shapeSearchResults.map((p, i) => (
                            <div key={i} onMouseDown={() => selectShapeSuggestion(p)}
                              className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0">
                              <span className="font-bold text-orange-700 uppercase">{p.shape}</span>
                              <span className="text-slate-700 font-bold ml-2 uppercase">{p.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {productForm.product_type === 'Lens' && (
                  <>
                    <div className="flex flex-col relative">
                      <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Lens Type <span className="ml-1 normal-case font-normal text-blue-400">● click to select</span>
                      </label>
                      <div className="border-2 border-slate-300 p-2 rounded text-xs font-bold uppercase outline-none cursor-pointer bg-white flex items-center justify-between hover:border-teal-400 transition"
                        onClick={() => setShowLensTypePopup(v => !v)}>
                        <span className={productForm.lens_type ? 'text-teal-700' : 'text-slate-400'}>
                          {productForm.lens_type || 'Select lens type(s)...'}
                        </span>
                        <span className="text-slate-400 text-[10px] ml-2">{showLensTypePopup ? '▲' : '▼'}</span>
                      </div>
                      {showLensTypePopup && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-white border-2 border-teal-400 rounded shadow-xl mt-0.5 p-3">
                          <div className="text-[10px] font-black text-teal-700 uppercase mb-2 tracking-wide">Select Lens Type(s):</div>
                          <div className="flex flex-wrap gap-2">
                            {['Constant Use','Reading Wear','Distance Wear','Single Vision','Progressive','Bifocal','Trifocal'].map(option => (
                              <label key={option}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border cursor-pointer text-xs font-bold transition select-none
                                  ${selectedLensTypes.includes(option) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300 hover:border-teal-400 hover:text-teal-600'}`}>
                                <input type="checkbox" className="hidden" checked={selectedLensTypes.includes(option)} onChange={() => toggleLensTypeOption(option)} />
                                {selectedLensTypes.includes(option) ? '✓ ' : ''}{option}
                              </label>
                            ))}
                          </div>
                          <div className="mt-2 flex justify-between items-center border-t pt-2">
                            <span className="text-[10px] text-slate-400 italic">
                              {selectedLensTypes.length > 0 ? `Selected: ${selectedLensTypes.join(', ')}` : 'None selected'}
                            </span>
                            <button type="button" onClick={() => setShowLensTypePopup(false)}
                              className="bg-teal-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-teal-700 transition">Done ✓</button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col relative">
                      <label className="text-[10px] font-bold  text-blue-600 uppercase mb-1">
                        Refractive Index <span className="ml-1 normal-case font-normal text-blue-400">● type to search</span>
                      </label>
                      <input className="border-2 border-blue-300 p-2 rounded text-black text-xs font-bold bg-blue-50 outline-none focus:border-blue-500 transition"
                        placeholder="e.g. 1.61, 1.67, 1.74..."
                        value={productForm.refractive_index}
                        onChange={e => handleIndexSearch(e.target.value)}
                        onBlur={() => setTimeout(() => setShowIndexDropdown(false), 200)} autoComplete="off" />
                      {showIndexDropdown && indexSearchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-b shadow-xl max-h-52 overflow-y-auto">
                          {indexSearchResults.map((p, i) => (
                            <div key={i} onMouseDown={() => selectIndexSuggestion(p)}
                              className="px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 border-b last:border-0 flex justify-between items-center">
                              <div>
                                <span className="font-bold text-blue-700">{p.refractive_index}</span>
                                <span className="text-slate-700 ml-2 uppercase">{p.name}</span>
                              </div>
                              <div className="text-green-600 font-bold text-[10px]">MRP ₹{p.sale_price}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <LensRxMatrix rx={itemRx} onChange={setItemRx} />
                  </>
                )}

                {productForm.product_type === 'Solutions' && (
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Volume (ml)</label>
                    <input className="border p-2 rounded text-xs" value={productForm.volume}
                      onChange={e => setProductForm({ ...productForm, volume: e.target.value })} />
                  </div>
                )}

                <div className="md:col-span-3 flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1">Technical Notes</label>
                  <textarea className="border p-2 rounded text-black text-xs" rows="2"
                    value={productForm.product_notes}
                    onChange={e => setProductForm({ ...productForm, product_notes: e.target.value })} />
                </div>
              </div>

              <div className="p-3 bg-slate-50 flex justify-between items-center border-t sticky bottom-0">
                <div className="text-[10px] text-slate-400">
                  {codeStatus === 'found'     && '✅ Existing purchase record — added directly to sale'}
                  {codeStatus === 'not_found' && '⚠️ New product — will be saved to Products & Purchase tables first'}
                  {codeStatus === null        && 'Search by product code or barcode above, or fill manually for a new product'}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={closeModal}
                    className="px-5 py-1.5 rounded text-xs font-bold text-slate-600 hover:bg-slate-200 transition">Cancel</button>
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