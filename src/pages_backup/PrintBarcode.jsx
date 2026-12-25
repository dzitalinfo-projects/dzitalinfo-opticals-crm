import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Barcode from 'react-barcode';
import API_BASE_URL from '../config';

export default function PrintBarcode() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);

  useEffect(() => {
    axios.get(`${API_BASE_URL}api?action=get_store_item_detail&id=${id}`)
      .then(res => setItem(res.data))
      .catch(err => console.error("Error loading item", err));
  }, [id]);

  if (!item) return <div className="p-10 text-center font-bold">Loading...</div>;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4">
      
      {/* 1. BACK BUTTON (Hidden during print) */}
      <div className="mb-6 no-print">
        <button 
          onClick={() => navigate(-1)} 
          className="bg-slate-800 text-white px-6 py-2 rounded font-bold shadow-md hover:bg-slate-700 transition flex items-center gap-2"
        >
          ← BACK TO REPORT
        </button>
      </div>

      {/* 2. COMPACT STICKER CONTAINER (Only Barcode & MRP) */}
      <div className="bg-white p-3 border border-dashed border-slate-300 shadow-sm flex flex-col items-center justify-center w-[200px]">
        
        {/* BARCODE */}
        <Barcode 
          value={item.barcode} 
          width={1.2} 
          height={50} 
          fontSize={10}
          margin={0}
        />
        
        {/* MRP ONLY */}
        <div className="mt-2 text-center">
            <span className="text-xs font-black">MRP: ₹{item.sale_price}</span>
        </div>
      </div>

      {/* 3. PRINT ACTION (Hidden during print) */}
      <div className="mt-8 no-print flex flex-col items-center">
        <button 
          onClick={() => window.print()} 
          className="bg-green-600 text-white px-12 py-3 rounded-full font-black shadow-xl hover:bg-green-700 transition transform active:scale-95"
        >
          🖨️ PRINT NOW
        </button>
        <p className="text-[10px] text-slate-400 mt-3 uppercase tracking-widest font-bold">Optimized for Sticker Printer</p>
      </div>

      {/* PRINT STYLES */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; padding: 0; background: white; }
          .min-h-screen { min-height: 0 !important; display: block !important; }
          @page { 
            margin: 0; 
            size: auto; 
          }
          /* Ensure sticker is aligned to top-left for thermal printers */
          div { box-shadow: none !important; border: none !important; }
        }
      `}} />
    </div>
  );
}