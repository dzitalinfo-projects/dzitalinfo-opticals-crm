import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';

export default function Layout({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showReports, setShowReports] = useState(false);
  const [showMaster, setShowMaster] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showMobileReports, setShowMobileReports] = useState(false);
  const [showMobileMaster, setShowMobileMaster] = useState(false);
  const dropdownRef = useRef(null);
  const masterRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowReports(false);
      }
      if (masterRef.current && !masterRef.current.contains(event.target)) {
        setShowMaster(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const closeMobile = () => {
    setIsMobileMenuOpen(false);
    setShowMobileReports(false);
    setShowMobileMaster(false);
  };

  const masterPaths = ['/accounts', '/company-settings', '/products'];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col w-full">
      {/* COMPACT TOP NAV */}
      <nav className="bg-slate-900 text-white shadow-md sticky top-0 z-50 w-full">
        <div className="max-w-full px-4 h-12 flex items-center justify-between">

          {/* LEFT: Brand & Desktop Menu */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden text-white p-1 hover:bg-slate-800 rounded transition"
            >
              {isMobileMenuOpen ? '✕' : '☰'}
            </button>

            <div
              className="font-black text-sm tracking-tighter cursor-pointer text-blue-400 whitespace-nowrap"
              onClick={() => navigate('/')}
            >
              DZITALINFO <span className="text-white">OPTICALS</span>
            </div>

            <div className="hidden lg:flex items-center gap-1">

              <Link
                to="/dashboard"
                className={`px-3 py-1 rounded text-[11px] font-bold transition-all ${
                  location.pathname === '/dashboard'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🏠 HOME
              </Link>

              {/* MASTER DATA DROPDOWN */}
              <div className="relative" ref={masterRef}>
                <button
                  onClick={() => setShowMaster(!showMaster)}
                  className={`px-3 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
                    masterPaths.includes(location.pathname)
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  MASTER DATA {showMaster ? '▲' : '▼'}
                </button>
                {showMaster && (
                  <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-2xl border border-slate-200 py-1 z-50">
                    <Link
                      to="/company-settings"
                      onClick={() => setShowMaster(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      🏢 COMPANY
                    </Link>
                    <Link
                      to="/accounts"
                      onClick={() => setShowMaster(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      👤 ACCOUNTS
                    </Link>
                    <Link
                      to="/products"
                      onClick={() => setShowMaster(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      📦 PRODUCTS
                    </Link>
                  </div>
                )}
              </div>

              <Link
                to="/purchase-entry"
                className={`px-3 py-1 rounded text-[11px] font-bold transition-all ${
                  location.pathname.startsWith('/purchase-entry')
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                PURCHASE ENTRY
              </Link>

              <Link
                to="/order-panel"
                className={`px-3 py-1 rounded text-[11px] font-bold transition-all ${
                  location.pathname.startsWith('/order-panel')
                    ? 'bg-green-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                NEW SALE
              </Link>

              {/* REPORTS DROPDOWN */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowReports(!showReports)}
                  className={`px-3 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
                    location.pathname.includes('report')
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  REPORTS {showReports ? '▲' : '▼'}
                </button>
                {showReports && (
                  <div className="absolute left-0 mt-2 w-52 bg-white rounded-md shadow-2xl border border-slate-200 py-1 z-50">
                    {/* <Link
                      to="/purchase-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      📊 PURCHASE REPORT
                    </Link> */}
                    {/* ✅ NEW: DETAILED PURCHASE */}
                    <Link
                      to="/detailed-purchase-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      🔍 DETAILED PURCHASE
                    </Link>
                    {/* <Link
                      to="/sales-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      📜 SALES REPORT
                    </Link> */}
                    <Link
                      to="/detailed-sales-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      📋 DETAILED SALES
                    </Link>
                    <Link
                      to="/today-activity-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      📅 TODAY'S ACTIVITY
                    </Link>
                    <Link
                      to="/dob-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      🎂 DOB REPORT
                    </Link>
                    <Link
                      to="/pending-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-orange-700 hover:bg-orange-50 border-b border-slate-100"
                    >
                      ⏳ PENDING REPORT
                    </Link>
                    <Link
                      to="/stock-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100"
                    >
                      📦 STOCK INVENTORY
                    </Link>
                    <Link
                      to="/barcode-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                    >
                      🏷️ BARCODE REPORT
                    </Link>
                    <Link
                      to="/customer-info-report"
                      onClick={() => setShowReports(false)}
                      className="block px-4 py-2 text-[11px] font-bold text-green-700 hover:bg-green-50"
                    >
                      👥 CUSTOMER INFO
                    </Link> 
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* RIGHT: User & Logout */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-slate-500 text-[10px] font-mono border-r border-slate-800 pr-4">
              {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase hidden sm:inline">
                {user?.username || 'Admin'}
              </span>
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-[10px] font-bold uppercase transition-all shadow-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE MENU */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-slate-800 border-t border-slate-700 flex flex-col p-2 space-y-1 w-full">
            <Link
              to="/dashboard"
              onClick={closeMobile}
              className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50"
            >
              🏠 DASHBOARD
            </Link>

            {/* COLLAPSIBLE MOBILE MASTER DATA */}
            <div>
              <button
                onClick={() => setShowMobileMaster(!showMobileMaster)}
                className="w-full text-left p-3 text-xs font-bold hover:bg-slate-700 rounded flex justify-between items-center transition-colors border-b border-slate-700/50"
              >
                <span className={masterPaths.includes(location.pathname) ? 'text-indigo-400' : ''}>
                  🗂️ MASTER DATA
                </span>
                <span>{showMobileMaster ? '−' : '+'}</span>
              </button>
              {showMobileMaster && (
                <div className="bg-slate-900 rounded-md mt-1 ml-4 border-l-2 border-indigo-500 overflow-hidden">
                  <Link
                    to="/company-settings"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • COMPANY
                  </Link>
                  <Link
                    to="/accounts"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • ACCOUNTS
                  </Link>
                  <Link
                    to="/products"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white"
                  >
                    • PRODUCTS
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/purchase-entry"
              onClick={closeMobile}
              className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50"
            >
              📥 PURCHASE ENTRY
            </Link>

            <Link
              to="/order-panel"
              onClick={closeMobile}
              className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50"
            >
              🛒 NEW SALE
            </Link>

            {/* COLLAPSIBLE MOBILE REPORTS */}
            <div>
              <button
                onClick={() => setShowMobileReports(!showMobileReports)}
                className="w-full text-left p-3 text-xs font-bold hover:bg-slate-700 rounded flex justify-between items-center transition-colors"
              >
                <span className={location.pathname.includes('report') ? 'text-blue-400' : ''}>
                  📊 REPORTS
                </span>
                <span>{showMobileReports ? '−' : '+'}</span>
              </button>
              {showMobileReports && (
                <div className="bg-slate-900 rounded-md mt-1 ml-4 border-l-2 border-blue-500 overflow-hidden">
                  {/* <Link
                    to="/purchase-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • PURCHASE REPORT
                  </Link> */}
                  {/* ✅ NEW: DETAILED PURCHASE */}
                  <Link
                    to="/detailed-purchase-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • DETAILED PURCHASE
                  </Link>
                  {/* <Link
                    to="/sales-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • SALES REPORT
                  </Link> */}
                  <Link
                    to="/detailed-sales-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • DETAILED SALES
                  </Link>
                  <Link
                    to="/today-activity-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • TODAY'S ACTIVITY
                  </Link> 
                  <Link
                    to="/dob-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • DOB REPORT
                  </Link>
                  <Link
                    to="/pending-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-orange-400 hover:text-white border-b border-slate-800"
                  >
                    • PENDING REPORT
                  </Link>
                  <Link
                    to="/stock-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800"
                  >
                    • STOCK INVENTORY
                  </Link>
                  <Link
                    to="/barcode-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-blue-400 hover:text-white"
                  >
                    • BARCODE REPORT
                  </Link>
                  <Link
                    to="/customer-info-report"
                    onClick={closeMobile}
                    className="block p-3 text-[11px] font-bold text-green-400 hover:text-white"
                  >
                    • CUSTOMER INFO
                  </Link>
                </div>
              )}
            </div>

          </div>
        )}
      </nav>

      <main className="flex-1 w-full p-2 md:p-4">
        <div className="w-full max-w-full">
          <Outlet />
        </div>
      </main>

      <footer className="bg-white border-t py-1 text-center text-slate-400 text-[9px] uppercase tracking-widest w-full">
        Dzitalinfo Opticals &copy; 2026
      </footer>
    </div>
  );
}