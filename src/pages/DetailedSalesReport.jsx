import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import API_BASE_URL from '../config';

export default function DetailedSalesReport() {
  const navigate = useNavigate();
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [company, setCompany] = useState(null);
  const showGst = company ? Number(company.gst_enabled) !== 0 : true;
  const [rxLoading, setRxLoading] = useState(false);
  const [filters, setFilters] = useState({
    from:     new Date().toISOString().split('T')[0],
    to:       new Date().toISOString().split('T')[0],
    customer: '',
    mobile:   '',
    doctor:   '',
    product:  ''
  });

  // ── Summary totals ──────────────────────────────────────────────
  const totalBills       = rows.length;
  const totalQty         = rows.reduce((s, r) => s + Number(r.total_qty         || 0), 0);
  const totalSale        = rows.reduce((s, r) => s + Number(r.total_amount      || 0), 0);
  const totalCash        = rows.reduce((s, r) => s + Number(r.cash              || 0), 0);
  const totalOnline      = rows.reduce((s, r) => s + Number(r.online_cash       || 0), 0);
  const totalFinalCash   = rows.reduce((s, r) => s + Number(r.final_cash        || 0), 0);
  const totalFinalOnline = rows.reduce((s, r) => s + Number(r.final_online_cash || 0), 0);
  const totalCollected   = totalCash + totalOnline + totalFinalCash + totalFinalOnline;
  const totalBalance     = rows.reduce((s, r) => s + Math.max(0, Number(r.balance_due || 0)), 0);
 const totalTaxable = rows.reduce((s, r) => s + Number(r.total_taxable_value || 0), 0);
const totalTax     = rows.reduce((s, r) => s + Number(r.total_tax_value     || 0), 0);
  // ── Fetch main report ───────────────────────────────────────────
  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action:   'get_detailed_sales_report',
        from:     filters.from,
        to:       filters.to,
        customer: filters.customer,
        mobile:   filters.mobile,
        doctor:   filters.doctor,
        product:  filters.product
      });
      const res = await axios.get(`${API_BASE_URL}api.php?${params}`);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
    const clientCode = localStorage.getItem("optical_client_code") || "";
    axios.get(`${API_BASE_URL}api.php?action=get_company&client_code=${encodeURIComponent(clientCode)}`)
      .then(res => { if (res.data && res.data.id) setCompany(res.data); })
      .catch(err => console.error("Company fetch error:", err));
  }, []);

  const upd = (k, v) => setFilters(p => ({ ...p, [k]: v }));

  // ── Helper: is an Rx value meaningful? ─────────────────────────
  const hasRx = (v) => v && v !== '' && v !== '0' && v !== '0.00' && v !== '0000-00-00';
  const rv    = (v) => hasRx(v) ? v : '-';

  // ── Fetch Rx data (transactions + items) ───────────────────────
  const fetchRxData = async () => {
    const params = new URLSearchParams({
      action:   'get_sales_with_rx',
      from:     filters.from,
      to:       filters.to,
      customer: filters.customer,
      mobile:   filters.mobile,
      doctor:   filters.doctor,
    });
    const res = await axios.get(`${API_BASE_URL}api.php?${params}`);
    return res.data; // { transactions, items }
  };

  // ── Pick best Rx source for a transaction ──────────────────────
  // Prefers lens item with Rx data, falls back to transaction header
  const getRxSource = (t, txItems) => {
    const lensItem = txItems.find(i =>
      ['Lens', 'Contact Lens'].includes(i.product_type) &&
      (hasRx(i.dv_re_cyl) || hasRx(i.dv_le_cyl) || hasRx(i.dv_re_sph) || hasRx(i.add_re_sph))
    );
    return lensItem || t;
  };

  // ── Delete sale ─────────────────────────────────────────────────
  const deleteSale = async (id) => {
    if (!window.confirm('Delete this invoice? Items will return to stock.')) return;
    try {
      const res = await axios.get(`${API_BASE_URL}api.php?action=delete_transaction&id=${id}`);
      alert(res.data.message);
      fetchReport();
    } catch { alert('Delete failed'); }
  };

  // ── SMS Modal State Configuration ──────────────────────────────
  const [smsModal, setSmsModal] = useState({
    isOpen: false,
    status: 'idle', // 'idle' | 'sending' | 'success' | 'error'
    message: '',
    title: '',
    apiLog: ''
  });

  // ── Send SMS ────────────────────────────────────────────────────
// ── Send SMS ────────────────────────────────────────────────────
  const sendSMS = async (row) => {
    const clientCode = localStorage.getItem("optical_client_code") || "";
    
    // Explicitly target row.mobile context for notification processing
    const phone = row.bill_number || '';
    const name = row.account_name || 'Customer';
    const transactionId = row.id;

    if (!phone || phone === '-') {
      setSmsModal({
        isOpen: true,
        status: 'error',
        title: 'Dispatch Failed',
        message: 'No mobile contact number registered for this transaction row execution pointer.',
        apiLog: ''
      });
      return;
    }

    // Open Modal into loading state tracker block
    setSmsModal({
      isOpen: true,
      status: 'sending',
      title: 'Sending Notification',
      message: `Connecting to messaging engine for ${name} (${phone})...`,
      apiLog: ''
    });

    const smsUrl = `${API_BASE_URL}api.php?action=send_invoice_sms&customer_mobile=${encodeURIComponent(phone)}&customer_name=${encodeURIComponent(name)}&transaction_number=${transactionId}&msg_from=dzitalinfo-opticals-crm&to_sms=bill-invoice&client_code=${encodeURIComponent(clientCode)}`;
    
    try {
      const res = await axios.get(smsUrl);
      if (res.data && res.data.status === "success") {
        setSmsModal({
          isOpen: true,
          status: 'success',
          title: 'Dispatched Successfully',
          message: `Invoice share transaction notification linked and passed smoothly via WhatsApp gateway configuration profiles.`,
          apiLog: JSON.stringify(res.data.api_response || res.data, null, 2)
        });
      } else {
        setSmsModal({
          isOpen: true,
          status: 'error',
          title: 'Gateway Rejection',
          message: res.data.message || 'The gateway returned a parsing exception profile validation failure.',
          apiLog: JSON.stringify(res.data, null, 2)
        });
      }
    } catch (err) {
      console.error("SMS Engine Crash:", err);
      setSmsModal({
        isOpen: true,
        status: 'error',
        title: 'Network Failure',
        message: 'Could not connect with routing API servers. Inspect platform browser configurations.',
        apiLog: err.message
      });
    }
  };


  // ════════════════════════════════════════════════════════════════
  // EXPORT: Plain Excel (existing, no Rx)
  // ════════════════════════════════════════════════════════════════
  const exportExcel = async () => {
  setRxLoading(true);
  try {
    const { transactions, items } = await fetchRxData();

    const data = transactions.map(t => {
      const txItems = items.filter(i => String(i.transaction_id) === String(t.id));
      const src = getRxSource(t, txItems);
      const doctor = (src !== t && src.refer_name) ? src.refer_name : (t.refer_name || '-');
      const products = txItems.map(i =>
        [i.name || i.product_type, i.brand, i.lens_type, i.refractive_index]
          .filter(Boolean).join(' / ')
      ).join(' | ');

      return {
        'Date':           t.transaction_date,
		'Order #':        t.id,
        'Invoice #':      t.invoice_number || t.id,
        'Customer':       t.account_name || '',
        'Mobile':         t.bill_number || '',
        'Age':            t.age || '',
        'Doctor':         doctor,
        'Products':       products,
        'Total Amount':   Number(t.total_amount || 0).toFixed(2),
        'Cash':           Number(t.cash || 0).toFixed(2),
        'Online':         Number(t.online_cash || 0).toFixed(2),
        'Online Mode':    t.online_payment_mode || '-',
        'Final Cash':     Number(t.final_cash || 0).toFixed(2),
        'Final Online':   Number(t.final_online_cash || 0).toFixed(2),
        'Final Mode':     t.final_online_payment_mode || '-',
        'Final Pay Date': t.final_payment_date || '-',
        'Balance Due':    Number(t.balance_due || 0).toFixed(2),
        'Delivery Date':  t.delivery_date || '-',
        // ── Prescription ──────────────────────────────────────
        'DV RE SPH':      rv(src.dv_re_sph),
        'DV RE CYL':      rv(src.dv_re_cyl),
        'DV RE AXIS':     rv(src.dv_re_axis),
        'DV RE PD':       rv(src.dv_re_pd),
        'DV LE SPH':      rv(src.dv_le_sph),
        'DV LE CYL':      rv(src.dv_le_cyl),
        'DV LE AXIS':     rv(src.dv_le_axis),
        'DV LE PD':       rv(src.dv_le_pd),
        'NV RE SPH':      rv(src.nv_re_sph),
        'NV RE CYL':      rv(src.nv_re_cyl),
        'NV RE AXIS':     rv(src.nv_re_axis),
        'NV LE SPH':      rv(src.nv_le_sph),
        'NV LE CYL':      rv(src.nv_le_cyl),
        'NV LE AXIS':     rv(src.nv_le_axis),
        'ADD RE SPH':     rv(src.add_re_sph),
        'ADD LE SPH':     rv(src.add_le_sph || src.add_l_sph),
        'Address':        t.address || '',
      };
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Detailed Sales');
    XLSX.writeFile(wb, `Detailed_Sales_${filters.from}_${filters.to}.xlsx`);
  } catch (err) {
    console.error(err);
    alert('Export failed. Check console.');
  } finally {
    setRxLoading(false);
  }
};

  // ════════════════════════════════════════════════════════════════
  // EXPORT: Excel with TWO sheets — Sales + Prescriptions
  // ════════════════════════════════════════════════════════════════
  const exportExcelWithRx = async () => {
    setRxLoading(true);
    try {
      const { transactions, items } = await fetchRxData();
      const wb = XLSX.utils.book_new();

      // ── Sheet 1: Sales ──────────────────────────────────────────
      const salesData = transactions.map(r => ({
        'Date':           r.transaction_date,
        'Invoice #':      r.invoice_number || r.id,
        'Customer':       r.account_name || '',
        'Mobile':         r.bill_number || '',
        'Age':            r.age || '',
        'Doctor':         r.refer_name || '',
        'Delivery Date':  r.delivery_date || '',
        'Total ₹':        Number(r.total_amount || 0).toFixed(2),
        'Cash ₹':         Number(r.cash || 0).toFixed(2),
        'Online ₹':       Number(r.online_cash || 0).toFixed(2),
        'Online Mode':    r.online_payment_mode || '',
        'Final Cash ₹':   Number(r.final_cash || 0).toFixed(2),
        'Final Online ₹': Number(r.final_online_cash || 0).toFixed(2),
        'Final Mode':     r.final_online_payment_mode || '',
        'Final Pay Date': r.final_payment_date || '',
        'Balance Due ₹':  Number(r.balance_due || 0).toFixed(2),
        'Address':        r.address || '',
      }));

      const ws1 = XLSX.utils.json_to_sheet(salesData);
      // Style header row (bold)
      const range = XLSX.utils.decode_range(ws1['!ref']);
      for (let C = range.s.c; C <= range.e.c; C++) {
        const cellRef = XLSX.utils.encode_cell({ r: 0, c: C });
        if (ws1[cellRef]) {
          ws1[cellRef].s = { font: { bold: true }, fill: { fgColor: { rgb: '0F766E' } }, fontColor: { rgb: 'FFFFFF' } };
        }
      }
      XLSX.utils.book_append_sheet(wb, ws1, 'Sales');

      // ── Sheet 2: Prescriptions ──────────────────────────────────
      const rxRows = [];
      transactions.forEach(t => {
        const txItems = items.filter(i => String(i.transaction_id) === String(t.id));
        const src     = getRxSource(t, txItems);
        const doctor  = (src !== t && src.refer_name) ? src.refer_name : (t.refer_name || '');
        const products = txItems.map(i =>
          [i.name || i.product_type, i.brand, i.lens_type, i.refractive_index]
            .filter(Boolean).join(' / ')
        ).join(' | ');

        rxRows.push({
          'Invoice #':   t.invoice_number || t.id,
          'Date':        t.transaction_date,
          'Customer':    t.account_name || '',
          'Mobile':      t.bill_number || '',
          'Age':         t.age || '',
          'Doctor':      doctor,
          'Products':    products,
          // ── Distance Vision (DV) ─────────────────────────────
          'DV RE SPH':   rv(src.dv_re_sph),
          'DV RE CYL':   rv(src.dv_re_cyl),
          'DV RE AXIS':  rv(src.dv_re_axis),
          'DV RE PD':    rv(src.dv_re_pd),
          'DV RE VA':    rv(src.dv_re_va),
          'DV LE SPH':   rv(src.dv_le_sph),
          'DV LE CYL':   rv(src.dv_le_cyl),
          'DV LE AXIS':  rv(src.dv_le_axis),
          'DV LE PD':    rv(src.dv_le_pd),
          'DV LE VA':    rv(src.dv_le_va),
          // ── Near Vision (NV) ─────────────────────────────────
          'NV RE SPH':   rv(src.nv_re_sph),
          'NV RE CYL':   rv(src.nv_re_cyl),
          'NV RE AXIS':  rv(src.nv_re_axis),
          'NV LE SPH':   rv(src.nv_le_sph),
          'NV LE CYL':   rv(src.nv_le_cyl),
          'NV LE AXIS':  rv(src.nv_le_axis),
          // ── Add Power ────────────────────────────────────────
          'ADD RE SPH':  rv(src.add_re_sph),
          'ADD LE SPH':  rv(src.add_le_sph || src.add_l_sph),
          // ── Billing ──────────────────────────────────────────
          'Total ₹':     Number(t.total_amount || 0).toFixed(2),
          'Balance ₹':   Number(t.balance_due  || 0).toFixed(2),
        });
      });

      const ws2 = XLSX.utils.json_to_sheet(rxRows);
      XLSX.utils.book_append_sheet(wb, ws2, 'Prescriptions');

      XLSX.writeFile(wb, `Sales_With_Rx_${filters.from}_${filters.to}.xlsx`);
    } catch (err) {
      console.error(err);
      alert('Export failed. Check console.');
    } finally {
      setRxLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // EXPORT: Plain PDF (existing)
  // ════════════════════════════════════════════════════════════════
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text('DETAILED SALES REPORT', 14, 14);
    doc.setFontSize(8);
    doc.text(`Period: ${filters.from} to ${filters.to}  |  Total Bills: ${totalBills}  |  Total: ₹${totalSale.toFixed(2)}`, 14, 20);
    doc.autoTable({
      startY: 24,
      theme: 'grid',
      styles: { fontSize: 6.5 },
      headStyles: { fillColor: [15, 118, 110] },
      head: [['Date','INV#','Customer','Mobile','Doctor','Products','Qty','Total ₹','DV RE','DV LE','Cash','Online','Balance']],
      body: rows.map(r => [
        r.transaction_date,
		r.id,
        r.invoice_number || r.id,
        (r.account_name || '').toUpperCase(),
        r.bill_number || '-',
        r.sd_refer_names || r.refer_name || '-',
        r.product_names || '-',
        r.total_qty || 0,
        `₹${Number(r.total_amount || 0).toFixed(2)}`,
        `${r.dv_re_sph||'-'}/${r.dv_re_cyl||'-'}/${r.dv_re_axis||'-'}`,
        `${r.dv_le_sph||'-'}/${r.dv_le_cyl||'-'}/${r.dv_le_axis||'-'}`,
        `₹${Number(r.cash || 0).toFixed(2)}`,
        `₹${Number(r.online_cash || 0).toFixed(2)}`,
        `₹${Number(r.balance_due || 0).toFixed(2)}`,
      ])
    });
    doc.save(`Detailed_Sales_${filters.from}.pdf`);
  };

  // ════════════════════════════════════════════════════════════════
  // EXPORT: PDF with Sales table + Prescription table (2 pages)
  // ════════════════════════════════════════════════════════════════
  const exportPdfWithRx = async () => {
    setRxLoading(true);
    try {
      const { transactions, items } = await fetchRxData();
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      // ── PAGE 1: Sales Summary ───────────────────────────────────
      doc.setFontSize(14);
      doc.setTextColor(15, 118, 110);
      doc.text('DETAILED SALES REPORT', 14, 13);
      doc.setFontSize(8);
      doc.setTextColor(80, 80, 80);
      doc.text(
        `Period: ${filters.from}  →  ${filters.to}   |   Bills: ${transactions.length}   |   Total: ₹${transactions.reduce((s, r) => s + Number(r.total_amount || 0), 0).toFixed(2)}`,
        14, 19
      );

      doc.autoTable({
        startY: 23,
        theme: 'grid',
        styles:           { fontSize: 6, cellPadding: 1.5 },
        headStyles:       { fillColor: [15, 118, 110], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [240, 253, 250] },
        head: [[
          'Date', 'INV #', 'Customer', 'Mobile', 'Age', 'Doctor',
          'Products', 'Qty', 'Total ₹', 'Cash ₹', 'Online ₹', 'Final ₹', 'Balance ₹', 'Delivery'
        ]],
        body: transactions.map(r => [
          r.transaction_date,
          r.invoice_number || r.id,
          (r.account_name || '').toUpperCase(),
          r.bill_number || '-',
          r.age || '-',
          r.refer_name || '-',
          // products from items
          items.filter(i => String(i.transaction_id) === String(r.id))
               .map(i => i.name || i.product_type).filter(Boolean).join(', ') || '-',
          items.filter(i => String(i.transaction_id) === String(r.id))
               .reduce((s, i) => s + Math.abs(Number(i.quantity || 0)), 0),
          Number(r.total_amount || 0).toFixed(2),
          Number(r.cash || 0).toFixed(2),
          `${Number(r.online_cash || 0).toFixed(2)}${r.online_payment_mode ? '\n(' + r.online_payment_mode + ')' : ''}`,
          (Number(r.final_cash || 0) + Number(r.final_online_cash || 0)).toFixed(2),
          Number(r.balance_due || 0).toFixed(2),
          r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '-',
        ]),
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 12) {
            const val = parseFloat(data.cell.raw);
            if (val > 0) {
              data.cell.styles.textColor  = [185, 28, 28];
              data.cell.styles.fontStyle  = 'bold';
            } else {
              data.cell.styles.textColor  = [21, 128, 61];
            }
          }
        }
      });

      // ── PAGE 2: Prescriptions ───────────────────────────────────
      doc.addPage();
      doc.setFontSize(14);
      doc.setTextColor(99, 36, 168);
      doc.text('PRESCRIPTION REPORT', 14, 13);
      doc.setFontSize(8);
      doc.setTextColor(80, 80, 80);
      doc.text(`Period: ${filters.from}  →  ${filters.to}   |   Total Invoices: ${transactions.length}`, 14, 19);

      const rxBody = [];
      transactions.forEach(t => {
        const txItems = items.filter(i => String(i.transaction_id) === String(t.id));
        const src     = getRxSource(t, txItems);
        const doctor  = (src !== t && src.refer_name) ? src.refer_name : (t.refer_name || '-');
        const productStr = txItems.map(i =>
          [i.name || '', i.brand || '', i.lens_type || '', i.refractive_index || '']
            .filter(Boolean).join('/')
        ).filter(Boolean).join('\n') || '-';

        rxBody.push([
          t.invoice_number || t.id,
          t.transaction_date,
          (t.account_name || '').toUpperCase(),
          t.bill_number || '-',
          t.age || '-',
          doctor,
          // DV RE: SPH / CYL / AXIS
          `${rv(src.dv_re_sph)} / ${rv(src.dv_re_cyl)} / ${rv(src.dv_re_axis)}`,
          // DV LE: SPH / CYL / AXIS
          `${rv(src.dv_le_sph)} / ${rv(src.dv_le_cyl)} / ${rv(src.dv_le_axis)}`,
          // PD
          rv(src.dv_re_pd) !== '-' ? `RE:${rv(src.dv_re_pd)} LE:${rv(src.dv_le_pd)}` : '-',
          // NV RE: SPH / CYL / AXIS
          `${rv(src.nv_re_sph)} / ${rv(src.nv_re_cyl)} / ${rv(src.nv_re_axis)}`,
          // NV LE: SPH / CYL / AXIS
          `${rv(src.nv_le_sph)} / ${rv(src.nv_le_cyl)} / ${rv(src.nv_le_axis)}`,
          // ADD
          `RE:${rv(src.add_re_sph)}\nLE:${rv(src.add_le_sph || src.add_l_sph)}`,
          // Amount
          `₹${Number(t.total_amount || 0).toFixed(2)}`,
          // Balance
          Number(t.balance_due || 0) > 0
            ? `₹${Number(t.balance_due).toFixed(2)}`
            : 'Paid',
          // Products
          productStr,
        ]);
      });

      doc.autoTable({
        startY: 23,
        theme: 'grid',
        styles:           { fontSize: 5.5, cellPadding: 1.5, overflow: 'linebreak' },
        headStyles:       { fillColor: [99, 36, 168], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 243, 255] },
        columnStyles: {
          0:  { cellWidth: 14 },   // INV #
          1:  { cellWidth: 17 },   // Date
          2:  { cellWidth: 26 },   // Customer
          3:  { cellWidth: 18 },   // Mobile
          4:  { cellWidth: 7  },   // Age
          5:  { cellWidth: 16 },   // Doctor
          6:  { cellWidth: 24 },   // DV RE
          7:  { cellWidth: 24 },   // DV LE
          8:  { cellWidth: 14 },   // PD
          9:  { cellWidth: 24 },   // NV RE
          10: { cellWidth: 24 },   // NV LE
          11: { cellWidth: 14 },   // ADD
          12: { cellWidth: 14 },   // Total
          13: { cellWidth: 12 },   // Balance
          14: { cellWidth: 0  },   // Products (auto remaining)
        },
        head: [[
          'INV #', 'Date', 'Customer', 'Mobile', 'Age', 'Doctor',
          'DV RE (S/C/A)', 'DV LE (S/C/A)', 'PD',
          'NV RE (S/C/A)', 'NV LE (S/C/A)',
          'ADD (RE/LE)', 'Total ₹', 'Balance',
          'Products / Brand / Lens'
        ]],
        body: rxBody,
        didParseCell: (data) => {
          // Colour balance column
          if (data.section === 'body' && data.column.index === 13) {
            if (data.cell.raw === 'Paid') {
              data.cell.styles.textColor = [21, 128, 61];
              data.cell.styles.fontStyle = 'bold';
            } else {
              data.cell.styles.textColor = [185, 28, 28];
              data.cell.styles.fontStyle = 'bold';
            }
          }
          // DV / NV columns — highlight if has data
          if (data.section === 'body' && [6,7,9,10].includes(data.column.index)) {
            if (data.cell.raw && !data.cell.raw.includes('-/-/-')) {
              data.cell.styles.textColor = [30, 64, 175];
            }
          }
          // ADD column
          if (data.section === 'body' && data.column.index === 11) {
            if (data.cell.raw && !data.cell.raw.includes('RE:-')) {
              data.cell.styles.textColor = [109, 40, 217];
            }
          }
        }
      });

      doc.save(`Sales_Rx_Report_${filters.from}_${filters.to}.pdf`);
    } catch (err) {
      console.error(err);
      alert('PDF export failed. Check console.');
    } finally {
      setRxLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // PRINT (browser)
  // ════════════════════════════════════════════════════════════════
  const printReport = () => {
    const printContent = `
      <html><head><title>Sales Report</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 10px; }
        h2 { font-size: 14px; margin-bottom: 4px; }
        p { font-size: 10px; color: #666; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #0f766e; color: white; padding: 5px 4px; text-align: left; font-size: 9px; }
        td { padding: 4px; border-bottom: 1px solid #e2e8f0; font-size: 9px; }
        tr:nth-child(even) { background: #f8fafc; }
        tfoot td { background: #1e293b; color: white; font-weight: bold; padding: 5px 4px; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .badge-due  { background: #fee2e2; color: #b91c1c; padding: 1px 4px; border-radius: 3px; }
        .badge-paid { background: #dcfce7; color: #15803d; padding: 1px 4px; border-radius: 3px; }
      </style></head><body>
      <h2>DETAILED SALES REPORT</h2>
      <p>Period: ${filters.from} to ${filters.to} | Total Bills: ${totalBills} | Total Sale: ₹${totalSale.toFixed(2)} | Collected: ₹${totalCollected.toFixed(2)} | Balance Due: ₹${totalBalance.toFixed(2)}</p>
      <table>
        <thead><tr>
          <th>Date</th><th>INV #</th><th>Customer</th><th>Mobile</th>
          <th>Doctor</th><th>Products</th><th class="text-center">Qty</th>
          <th class="text-right">Total ₹</th><th>Payment</th>
          <th class="text-right">Balance</th><th>Delivery</th>
        </tr></thead>
        <tbody>
          ${rows.map(r => {
            const balDue   = Number(r.balance_due || 0);
            const hasFinal = Number(r.final_cash || 0) + Number(r.final_online_cash || 0) > 0;
            let paymentStr = '';
            if (Number(r.cash || 0) > 0)
              paymentStr += `Cash ₹${Number(r.cash).toFixed(2)} `;
            if (Number(r.online_cash || 0) > 0)
              paymentStr += `Online ₹${Number(r.online_cash).toFixed(2)}${r.online_payment_mode ? '(' + r.online_payment_mode + ')' : ''} `;
            if (hasFinal) {
              if (Number(r.final_cash || 0) > 0)
                paymentStr += `| Final Cash ₹${Number(r.final_cash).toFixed(2)} `;
              if (Number(r.final_online_cash || 0) > 0)
                paymentStr += `Final Online ₹${Number(r.final_online_cash).toFixed(2)} `;
            }
            return `<tr>
              <td>${r.transaction_date}</td>
              <td>#${r.invoice_number || r.id}</td>
              <td>${(r.account_name || 'Guest').toUpperCase()}${r.age ? ' (' + r.age + 'y)' : ''}</td>
              <td>${r.bill_number || '-'}</td>
              <td>${(r.sd_refer_names || r.refer_name) ? 'Dr. ' + (r.sd_refer_names || r.refer_name) : '-'}</td>
              <td>${r.product_names || '-'}</td>
              <td class="text-center">${r.total_qty || 0}</td>
              <td class="text-right">₹${Number(r.total_amount || 0).toFixed(2)}</td>
              <td>${paymentStr || '-'}</td>
              <td class="text-right"><span class="${balDue > 0.005 ? 'badge-due' : 'badge-paid'}">${balDue > 0.005 ? '₹' + balDue.toFixed(2) : 'Paid ✓'}</span></td>
              <td>${r.delivery_date && r.delivery_date !== '0000-00-00' ? r.delivery_date : '-'}</td>
            </tr>`;
          }).join('')}
        </tbody>
        <tfoot><tr>
          <td colspan="6" class="text-right">Totals (${totalBills} bills):</td>
          <td class="text-center">${totalQty}</td>
          <td class="text-right">₹${totalSale.toFixed(2)}</td>
          <td>Cash ₹${(totalCash + totalFinalCash).toFixed(2)} | Online ₹${(totalOnline + totalFinalOnline).toFixed(2)} | Total ₹${totalCollected.toFixed(2)}</td>
          <td class="text-right">₹${totalBalance.toFixed(2)}</td>
          <td></td>
        </tr></tfoot>
      </table>
      </body></html>
    `;
    const win = window.open('', '_blank');
    win.document.write(printContent);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  // ── Helpers ──────────────────────────────────────────────────────
  const inputCls = 'border p-2 rounded text-xs w-full outline-none focus:border-teal-500';
  const labelCls = 'text-[10px] font-bold text-slate-500 uppercase mb-1 block';

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="bg-white p-4 rounded shadow border-t-4 border-teal-600 min-h-screen">

      {/* ── Title + Export Buttons ────────────────────────────── */}
      <div className="flex justify-between items-start mb-4 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-black text-teal-700 uppercase">Detailed Sales Report</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">
            One row per invoice — filter by date, product, customer, mobile or doctor
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {/* Standard exports */}
          <button onClick={exportExcel} disabled={rxLoading}
  className="bg-green-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-green-800 transition disabled:opacity-50 flex items-center gap-1">
  {rxLoading ? <span className="animate-spin inline-block">⟳</span> : '📗'}
  Excel
</button>
          <button onClick={exportPDF}
            className="bg-red-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-red-800 transition">
            PDF 📕
          </button>
          <button onClick={printReport}
            className="bg-slate-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-slate-800 transition">
            Print 🖨️
          </button>

          {/* Divider */}
          {/* <div className="w-px bg-slate-300 self-stretch mx-1" /> */}

          {/* Rx exports */}
          {/* <button
            onClick={exportExcelWithRx}
            disabled={rxLoading}
            className="bg-emerald-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-emerald-700 transition disabled:opacity-50 flex items-center gap-1"
            title="Excel: Sheet 1 = Sales, Sheet 2 = Prescriptions"
          >
            {rxLoading ? (
              <span className="animate-spin inline-block">⟳</span>
            ) : '🔬'}
            Excel + Rx
          </button>
          <button
            onClick={exportPdfWithRx}
            disabled={rxLoading}
            className="bg-purple-700 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-purple-800 transition disabled:opacity-50 flex items-center gap-1"
            title="PDF: Page 1 = Sales, Page 2 = Prescription table"
          >
            {rxLoading ? (
              <span className="animate-spin inline-block">⟳</span>
            ) : '🔬'}
            PDF + Rx
          </button> */}
        </div>
      </div>

      {/* ── Rx export info banner ─────────────────────────────── */}
      {/* <div className="mb-4 px-3 py-2 bg-purple-50 border border-purple-200 rounded text-[10px] text-purple-700 flex items-center gap-2">
        <span className="text-base">🔬</span>
        <span>
          <strong>Excel + Rx</strong> exports two sheets: <em>Sales</em> (billing details) and <em>Prescriptions</em> (DV / NV / ADD per eye).&nbsp;
          <strong>PDF + Rx</strong> exports two pages: Sales summary table + full prescription table with SPH / CYL / AXIS per eye.
        </span>
      </div> */}

      {/* ── Filters ───────────────────────────────────────────── */}
      <div className="bg-slate-50 border rounded p-4 mb-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div>
          <label className={labelCls}>From Date</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.from} onChange={e => upd('from', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>To Date</label>
          <input type="date" className={inputCls}
            style={{ backgroundColor: '#c3c6fe', color: '#000', WebkitTextFillColor: '#000' }}
            value={filters.to} onChange={e => upd('to', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Customer Name</label>
          <input className={inputCls} placeholder="Search customer..."
            value={filters.customer} onChange={e => upd('customer', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Mobile No</label>
          <input className={inputCls} placeholder="Search mobile..."
            value={filters.mobile} onChange={e => upd('mobile', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Doctor / Referral</label>
          <input className={inputCls} placeholder="Search doctor..."
            value={filters.doctor} onChange={e => upd('doctor', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div>
          <label className={labelCls}>Product / Code / Brand</label>
          <input className={inputCls} placeholder="Search product..."
            value={filters.product} onChange={e => upd('product', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchReport()} />
        </div>
        <div className="flex flex-col justify-end">
          <button onClick={fetchReport} disabled={loading}
            className="bg-teal-600 text-white py-2 rounded font-bold text-xs hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Loading...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* ── Summary Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
        {[
          { label: 'Total Bills',      value: totalBills,                     color: 'text-slate-700',  bg: 'bg-slate-100', prefix: '',  raw: true },
          { label: 'Total Items',      value: totalQty,                       color: 'text-slate-600',  bg: 'bg-slate-50',  prefix: '',  raw: true },
          { label: 'Total Sale',       value: totalSale,                      color: 'text-green-700',  bg: 'bg-green-50',  prefix: '₹' },
          { label: 'Cash Collected',   value: totalCash + totalFinalCash,     color: 'text-blue-700',   bg: 'bg-blue-50',   prefix: '₹' },
          { label: 'Online Collected', value: totalOnline + totalFinalOnline, color: 'text-purple-700', bg: 'bg-purple-50', prefix: '₹' },
          { label: 'Total Collected',  value: totalCollected,                 color: 'text-teal-700',   bg: 'bg-teal-50',   prefix: '₹' },
          { label: 'Balance Due',      value: totalBalance,                   color: 'text-red-700',    bg: 'bg-red-50',    prefix: '₹' },
        ].map(c => (
          <div key={c.label} className={`${c.bg} rounded p-3 border`}>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{c.label}</p>
            <p className={`text-lg font-black ${c.color}`}>
              {c.prefix}{c.raw ? c.value : c.value.toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      {/* ── Table ─────────────────────────────────────────────── */}
      <div className="overflow-x-auto border rounded">
        <table className="w-full text-left text-[11px] border-collapse">
          <thead className="bg-slate-800 text-white uppercase sticky top-0">
            <tr>
              <th className="p-2 whitespace-nowrap">Date</th>
			  <th className="p-2 whitespace-nowrap">Order Number</th>
              <th className="p-2 whitespace-nowrap">INV #</th>
              <th className="p-2 whitespace-nowrap">Customer</th>
              <th className="p-2 whitespace-nowrap">Mobile</th>
              <th className="p-2 whitespace-nowrap">Doctor</th>
              <th className="p-2 whitespace-nowrap">Products</th>
              <th className="p-2 whitespace-nowrap">Types / Brands</th>
              <th className="p-2 text-center whitespace-nowrap">Items</th>
              <th className="p-2 text-right whitespace-nowrap">Total ₹</th>
              <th className="p-2 whitespace-nowrap">Payment</th>
              <th className="p-2 text-right whitespace-nowrap">Balance ₹</th>
              <th className="p-2 whitespace-nowrap">Delivery</th>
              {showGst && <th className="p-2 text-right whitespace-nowrap">Taxable ₹</th>}
              {showGst && <th className="p-2 text-right whitespace-nowrap">Tax ₹</th>}
              <th className="p-2 text-center whitespace-nowrap">Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={showGst ? 16 : 14} className="p-10 text-center text-teal-600 font-bold">Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={showGst ? 16 : 14} className="p-10 text-center text-slate-400 italic">
                  No records found. Adjust filters and click Search.
                </td>
              </tr>
            ) : rows.map((r, idx) => {
              const balDue   = Number(r.balance_due || 0);
              const hasFinal = Number(r.final_cash || 0) + Number(r.final_online_cash || 0) > 0;

              return (
                <tr key={r.id}
                  className={`border-b transition hover:bg-teal-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>

                  {/* Date */}
                  <td className="p-2 whitespace-nowrap text-slate-500">{r.transaction_date}</td>
				  
				  {/* Order Number */}
                  <td className="p-2 font-mono font-bold text-slate-700 whitespace-nowrap">
                    {r.id}
                  </td>

                  {/* Invoice # */}
                  <td className="p-2 font-mono font-bold text-teal-700 whitespace-nowrap">
                    #{r.invoice_number || r.id}
                  </td>

                  {/* Customer */}
                  <td className="p-2 font-bold uppercase text-slate-700 whitespace-nowrap">
                    {r.account_name || 'Guest'}
                    {r.age ? <span className="ml-1 text-[9px] text-slate-400 font-normal">({r.age}y)</span> : ''}
                  </td>

                  {/* Mobile */}
                  <td className="p-2 font-mono text-slate-500 whitespace-nowrap">{r.bill_number || '-'}</td>

                  {/* Doctor */}
                  <td className="p-2 text-red-600 font-bold whitespace-nowrap text-[10px]">
                    {(r.sd_refer_names || r.refer_name)
                      ? `Dr. ${r.sd_refer_names || r.refer_name}`
                      : '-'}
                  </td>

                  {/* Products */}
                  <td className="p-2 max-w-[160px]">
                    <div className="font-bold text-blue-700 text-[10px] leading-tight">
                      {r.product_names || '-'}
                    </div>
                  </td>

                  {/* Types / Brands */}
                  <td className="p-2 whitespace-nowrap text-[10px]">
                    {r.product_types && <div className="text-purple-600 font-bold">{r.product_types}</div>}
                    {r.brands        && <div className="text-slate-400">{r.brands}</div>}
                  </td>

                  {/* Items count + qty */}
                  <td className="p-2 text-center whitespace-nowrap">
                    <div className="font-black text-slate-700">{r.total_qty || 0}</div>
                    <div className="text-[9px] text-slate-400">{r.item_count || 0} lines</div>
                  </td>

                  {/* Total Amount */}
                  <td className="p-2 text-right font-black text-green-700 whitespace-nowrap">
                    ₹{Number(r.total_amount || 0).toFixed(2)}
                  </td>

                  {/* Payment */}
                  <td className="p-2 whitespace-nowrap text-[10px]">
                    {Number(r.cash || 0) > 0 &&
                      <div className="text-green-600 font-bold">
                        💵 ₹{Number(r.cash).toFixed(2)}
                      </div>}
                    {Number(r.online_cash || 0) > 0 &&
                      <div className="text-blue-600 font-bold">
                        📱 ₹{Number(r.online_cash).toFixed(2)}
                        {r.online_payment_mode &&
                          <span className="text-slate-400 ml-1 font-normal">({r.online_payment_mode})</span>}
                      </div>}
                    {hasFinal && (
                      <div className="mt-0.5 border-t border-dashed border-amber-300 pt-0.5">
                        {Number(r.final_cash || 0) > 0 &&
                          <div className="text-amber-700 font-bold">
                            💵 ₹{Number(r.final_cash).toFixed(2)}
                            <span className="text-amber-400 font-normal text-[9px] ml-1">final</span>
                          </div>}
                        {Number(r.final_online_cash || 0) > 0 &&
                          <div className="text-amber-600 font-bold">
                            📱 ₹{Number(r.final_online_cash).toFixed(2)}
                            {r.final_online_payment_mode &&
                              <span className="text-slate-400 ml-1 font-normal">({r.final_online_payment_mode})</span>}
                            <span className="text-amber-400 font-normal text-[9px] ml-1">final</span>
                          </div>}
                        {r.final_payment_date &&
                          <div className="text-slate-400 text-[9px]">{r.final_payment_date}</div>}
                      </div>
                    )}
                    {Number(r.cash || 0) === 0 && Number(r.online_cash || 0) === 0 && !hasFinal &&
                      <span className="text-slate-300">-</span>}
                  </td>

                  {/* Balance Due */}
                  <td className="p-2 text-right whitespace-nowrap">
                    {balDue > 0.005
                      ? <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-red-50 text-red-700 border border-red-200 font-bold">
                          ₹{balDue.toFixed(2)}
                        </span>
                      : <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-green-50 text-green-700 border border-green-200 font-bold">
                          Paid ✓
                        </span>}
                  </td>

                  {/* Delivery Date */}
                  <td className="p-2 whitespace-nowrap text-[10px]">
                    {r.delivery_date && r.delivery_date !== '0000-00-00'
                      ? <span className={`px-1.5 py-0.5 rounded font-bold ${
                          r.delivery_date < new Date().toISOString().split('T')[0]
                            ? 'bg-red-100 text-red-700'
                            : r.delivery_date === new Date().toISOString().split('T')[0]
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-blue-50 text-blue-600'
                        }`}>{r.delivery_date}</span>
                      : <span className="text-slate-300">-</span>}
                  </td>
                  {/* Taxable Value */}
                  {showGst && (
                    <>
                      <td className="p-2 text-right whitespace-nowrap text-[10px]">
                        {Number(r.total_taxable_value || 0) > 0
                          ? <span className="text-slate-600">₹{Number(r.total_taxable_value).toFixed(2)}</span>
                          : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="p-2 text-right whitespace-nowrap text-[10px]">
                        {Number(r.total_tax_value || 0) > 0
                          ? <span className="text-orange-600 font-bold">₹{Number(r.total_tax_value).toFixed(2)}</span>
                          : <span className="text-slate-300">-</span>}
                      </td>
                    </>
                  )}
                  {/* Actions */}
                  <td className="p-2 text-center whitespace-nowrap">
                    <div className="flex gap-1 justify-center">
                      <button onClick={() => sendSMS(r)}
                        className="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-green-600 hover:text-white transition">
                        SMS
                      </button>
                         <button onClick={() => {
                        const code = localStorage.getItem("optical_client_code") || "";
                        navigate(`/print-invoice/${r.id}?client_code=${encodeURIComponent(code)}`);
                      }}
                        className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white transition">
                        Print
                      </button>
                      <button onClick={() => navigate(`/order-panel/${r.id}`)}
                        className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-amber-600 hover:text-white transition">
                        Edit
                      </button>
                      <button onClick={() => deleteSale(r.id)}
                        className="bg-red-100 text-red-700 px-2 py-1 rounded text-[10px] font-bold hover:bg-red-600 hover:text-white transition">
                        Del
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {rows.length > 0 && (
          <tfoot className="bg-slate-800 text-white font-black text-xs sticky bottom-0">
            <tr>
              <td colSpan="8" className="p-2 text-right uppercase text-slate-400 text-[10px]">
                Totals ({totalBills} bills):
              </td>
              <td className="p-2 text-center">
                <div>{totalQty}</div>
                <div className="text-[9px] text-slate-400 font-normal">qty</div>
              </td>
              <td className="p-2 text-right text-green-300">₹{totalSale.toFixed(2)}</td>
              <td className="p-2 text-[10px]">
                <div className="text-green-300">💵 ₹{(totalCash + totalFinalCash).toFixed(2)}</div>
                <div className="text-blue-300">📱 ₹{(totalOnline + totalFinalOnline).toFixed(2)}</div>
                <div className="text-slate-300 text-[9px]">Total: ₹{totalCollected.toFixed(2)}</div>
              </td>
              <td className="p-2 text-right text-red-300">₹{totalBalance.toFixed(2)}</td>
              <td className="p-2" />
              {showGst && (
                <>
                  <td className="p-2 text-right text-slate-300 text-[10px]">₹{totalTaxable.toFixed(2)}</td>
                  <td className="p-2 text-right text-orange-300 text-[10px]">₹{totalTax.toFixed(2)}</td>
                </>
              )}
              <td className="p-2" />
            </tr>
          </tfoot>
        )}
          
        </table>
      </div>
	  
	   {/* ── MODAL COMPONENT WINDOW OVERLAY ── */}
      {smsModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border-t-8 border-indigo-600 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="px-5 py-3 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-black text-slate-800 uppercase tracking-wide text-xs flex items-center gap-1.5">
                <span>💬</span> {smsModal.title}
              </h3>
              {smsModal.status !== 'sending' && (
              <button 
                onClick={() => setSmsModal(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
              )}
            </div>

            {/* Content Area */}
            <div className="p-5 text-center">
              {smsModal.status === 'sending' && (
                <div className="flex flex-col items-center py-4">
                  <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
                  <p className="text-xs font-medium text-slate-600">{smsModal.message}</p>
                </div>
              )}

              {smsModal.status === 'success' && (
                <div className="py-2">
                  <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-xl mx-auto mb-3">✓</div>
                  <p className="text-xs font-bold text-slate-800 mb-1">{smsModal.title}</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed px-4">{smsModal.message}</p>
                </div>
              )}

              {smsModal.status === 'error' && (
                <div className="py-2">
                  <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-xl mx-auto mb-3">✕</div>
                  <p className="text-xs font-bold text-slate-800 mb-1">{smsModal.title}</p>
                  <p className="text-[11px] text-red-600 leading-relaxed px-4">{smsModal.message}</p>
                </div>
              )}

              {/* Server Log Trace Output */}
              {smsModal.apiLog && (
                <div className="mt-4 text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Server API Logs</span>
                  <pre className="bg-slate-900 text-slate-300 p-2.5 rounded text-[9px] font-mono overflow-x-auto max-h-24 max-w-full">
                    {smsModal.apiLog}
                  </pre>
                </div>
              )}
            </div>

            {/* Actions Block Footer */}
            <div className="bg-slate-50 px-5 py-3 border-t flex justify-end">
              <button
                disabled={smsModal.status === 'sending'}
                onClick={() => setSmsModal(prev => ({ ...prev, isOpen: false }))}
                className="bg-slate-800 text-white px-4 py-1.5 rounded font-bold text-xs hover:bg-black transition disabled:opacity-40"
              >
                {smsModal.status === 'sending' ? 'Processing...' : 'Dismiss'}
              </button>
            </div>

          </div>
        </div>
      )}
	  
	  
    </div>
  );
}