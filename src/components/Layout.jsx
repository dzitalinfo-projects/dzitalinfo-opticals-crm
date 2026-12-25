import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function Layout({ user, permissions = [], onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showReports, setShowReports] = useState(false);
  const [showMaster, setShowMaster] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showMobileReports, setShowMobileReports] = useState(false);
  const [showMobileMaster, setShowMobileMaster] = useState(false);
  const dropdownRef = useRef(null);
  const masterRef = useRef(null);

  // ── Company name ───────────────────────────────────────────────────
  const [company, setCompany] = useState(null);

  useEffect(() => {
    axios.get(`${API_BASE_URL}api.php?action=get_company`)
      .then(res => { if (res.data?.company_name) setCompany(res.data); })
      .catch(() => {});
  }, []);

  // Split company name into two parts for the two-tone style:
  // e.g. "DZITALINFO OPTICALS" → ["DZITALINFO", "OPTICALS"]
  // If only one word, show it all in blue
  const rawName   = (company?.company_name || 'DZITALINFO OPTICALS').toUpperCase();
  const spaceIdx  = rawName.indexOf(' ');
  const part1     = spaceIdx > -1 ? rawName.slice(0, spaceIdx) : rawName;
  const part2     = spaceIdx > -1 ? rawName.slice(spaceIdx + 1) : '';
  const logoUrl   = company?.photo ? `${API_BASE_URL}${company.photo}` : null;

  // Footer name (full, title-case)
  const footerName = company?.company_name || 'Dzitalinfo Opticals';

  // ── Helper: check permission (admin bypasses all) ──────────────────
  const has = (perm) => permissions.includes('admin_all') || permissions.includes(perm);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setShowReports(false);
      if (masterRef.current && !masterRef.current.contains(event.target)) setShowMaster(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const closeMobile = () => {
    setIsMobileMenuOpen(false);
    setShowMobileReports(false);
    setShowMobileMaster(false);
  };

  const masterPaths = ['/accounts', '/company-settings', '/products', '/roles', '/users'];
  const denied = location.state?.denied;

  const showMasterMenu =
    has('view_accounts') || has('edit_accounts') ||
    has('view_products') || has('edit_products') ||
    has('view_company')  || has('edit_company')  ||
    has('manage_roles')  || has('manage_users');

  const showReportsMenu =
    has('view_purchase_report') || has('view_sales_report') ||
    has('view_stock_report')    || has('view_pending_report') ||
    has('view_barcode_report')  || has('view_customer_report') ||
    has('view_dob_report')      || has('view_today_report');

  // ── Brand component (reused in desktop + mobile) ───────────────────
  const Brand = () => (
    <div
      className="font-black text-sm tracking-tighter cursor-pointer flex items-center gap-2 whitespace-nowrap"
      onClick={() => navigate('/')}
    >
      {/* {logoUrl && (
        <img src={logoUrl} alt="logo" className="h-6 w-6 rounded object-cover flex-shrink-0" />
      )} */}
      <span className="text-blue-400">{part1}</span>
      {part2 && <span className="text-white">{' '}{part2}</span>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col w-full">
      {/* ── ACCESS DENIED BANNER ── */}
      {denied && (
        <div className="bg-red-600 text-white text-xs font-bold text-center py-2 px-4 animate-pulse">
          🚫 You don't have permission to access that page.
        </div>
      )}

      {/* ── TOP NAV ── */}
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

            <Brand />

            <div className="hidden lg:flex items-center gap-1">

              {/* HOME */}
              {has('view_dashboard') && (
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
              )}

              {/* MASTER DATA DROPDOWN */}
              {showMasterMenu && (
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
                      {has('view_company') && (
                        <Link to="/company-settings" onClick={() => setShowMaster(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          🏢 COMPANY
                        </Link>
                      )}
                      {has('view_accounts') && (
                        <Link to="/accounts" onClick={() => setShowMaster(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          👤 ACCOUNTS
                        </Link>
                      )}
                      {has('view_products') && (
                        <Link to="/products" onClick={() => setShowMaster(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          📦 PRODUCTS
                        </Link>
                      )}
                      {has('manage_roles') && (
                        <Link to="/roles" onClick={() => setShowMaster(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          🛡️ ROLES
                        </Link>
                      )}
                      {has('manage_users') && (
                        <Link to="/users" onClick={() => setShowMaster(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                          👥 USERS
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* PURCHASE ENTRY */}
              {has('add_purchase') && (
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
              )}

              {/* NEW SALE */}
              {has('add_sales') && (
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
              )}

              {/* REPORTS DROPDOWN */}
              {showReportsMenu && (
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
                      {has('view_purchase_report') && (
                        <Link to="/detailed-purchase-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          🔍 DETAILED PURCHASE
                        </Link>
                      )}
                      {has('view_sales_report') && (
                        <Link to="/detailed-sales-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          📋 DETAILED SALES
                        </Link>
                      )}
                      {has('view_today_report') && (
                        <Link to="/today-activity-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          📅 TODAY'S ACTIVITY
                        </Link>
                      )}
                      {has('view_dob_report') && (
                        <Link to="/dob-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          🎂 DOB REPORT
                        </Link>
                      )}
                      {has('view_pending_report') && (
                        <Link to="/pending-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-orange-700 hover:bg-orange-50 border-b border-slate-100">
                          ⏳ PENDING REPORT
                        </Link>
                      )}
                      {has('view_stock_report') && (
                        <Link to="/stock-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 border-b border-slate-100">
                          📦 STOCK INVENTORY
                        </Link>
                      )}
                      {has('view_barcode_report') && (
                        <Link to="/barcode-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50 border-b border-slate-100">
                          🏷️ BARCODE REPORT
                        </Link>
                      )}
                      {has('view_customer_report') && (
                        <Link to="/customer-info-report" onClick={() => setShowReports(false)}
                          className="block px-4 py-2 text-[11px] font-bold text-green-700 hover:bg-green-50">
                          👥 CUSTOMER INFO
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* RIGHT: User & Logout */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-slate-500 text-[10px] font-mono border-r border-slate-800 pr-4">
              {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase">{user?.username || 'Admin'}</span>
              </div>
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-[10px] font-bold uppercase transition-all shadow-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* ── MOBILE MENU ── */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-slate-800 border-t border-slate-700 flex flex-col p-2 space-y-1 w-full">
            {has('view_dashboard') && (
              <Link to="/dashboard" onClick={closeMobile}
                className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50">
                🏠 DASHBOARD
              </Link>
            )}

            {/* MOBILE MASTER DATA */}
            {showMasterMenu && (
              <div>
                <button
                  onClick={() => setShowMobileMaster(!showMobileMaster)}
                  className="w-full text-left p-3 text-xs font-bold hover:bg-slate-700 rounded flex justify-between items-center border-b border-slate-700/50"
                >
                  <span className={masterPaths.includes(location.pathname) ? 'text-indigo-400' : ''}>
                    🗂️ MASTER DATA
                  </span>
                  <span>{showMobileMaster ? '−' : '+'}</span>
                </button>
                {showMobileMaster && (
                  <div className="bg-slate-900 rounded-md mt-1 ml-4 border-l-2 border-indigo-500 overflow-hidden">
                    {has('view_company') && (
                      <Link to="/company-settings" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • COMPANY
                      </Link>
                    )}
                    {has('view_accounts') && (
                      <Link to="/accounts" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • ACCOUNTS
                      </Link>
                    )}
                    {has('view_products') && (
                      <Link to="/products" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • PRODUCTS
                      </Link>
                    )}
                    {has('manage_roles') && (
                      <Link to="/roles" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • ROLES
                      </Link>
                    )}
                    {has('manage_users') && (
                      <Link to="/users" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white">
                        • USERS
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            {has('add_purchase') && (
              <Link to="/purchase-entry" onClick={closeMobile}
                className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50">
                📥 PURCHASE ENTRY
              </Link>
            )}

            {has('add_sales') && (
              <Link to="/order-panel" onClick={closeMobile}
                className="p-3 text-xs font-bold hover:bg-slate-700 rounded border-b border-slate-700/50">
                🛒 NEW SALE
              </Link>
            )}

            {/* MOBILE REPORTS */}
            {showReportsMenu && (
              <div>
                <button
                  onClick={() => setShowMobileReports(!showMobileReports)}
                  className="w-full text-left p-3 text-xs font-bold hover:bg-slate-700 rounded flex justify-between items-center"
                >
                  <span className={location.pathname.includes('report') ? 'text-blue-400' : ''}>
                    📊 REPORTS
                  </span>
                  <span>{showMobileReports ? '−' : '+'}</span>
                </button>
                {showMobileReports && (
                  <div className="bg-slate-900 rounded-md mt-1 ml-4 border-l-2 border-blue-500 overflow-hidden">
                    {has('view_purchase_report') && (
                      <Link to="/detailed-purchase-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • DETAILED PURCHASE
                      </Link>
                    )}
                    {has('view_sales_report') && (
                      <Link to="/detailed-sales-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • DETAILED SALES
                      </Link>
                    )}
                    {has('view_today_report') && (
                      <Link to="/today-activity-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • TODAY'S ACTIVITY
                      </Link>
                    )}
                    {has('view_dob_report') && (
                      <Link to="/dob-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • DOB REPORT
                      </Link>
                    )}
                    {has('view_pending_report') && (
                      <Link to="/pending-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-orange-400 hover:text-white border-b border-slate-800">
                        • PENDING REPORT
                      </Link>
                    )}
                    {has('view_stock_report') && (
                      <Link to="/stock-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-slate-300 hover:text-white border-b border-slate-800">
                        • STOCK INVENTORY
                      </Link>
                    )}
                    {has('view_barcode_report') && (
                      <Link to="/barcode-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-blue-400 hover:text-white border-b border-slate-800">
                        • BARCODE REPORT
                      </Link>
                    )}
                    {has('view_customer_report') && (
                      <Link to="/customer-info-report" onClick={closeMobile}
                        className="block p-3 text-[11px] font-bold text-green-400 hover:text-white">
                        • CUSTOMER INFO
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </nav>

      <main className="flex-1 w-full p-2 md:p-4">
        <div className="w-full max-w-full">
          <Outlet />
        </div>
      </main>

      <footer className="bg-white border-t py-1 text-center text-slate-400 text-[9px] uppercase tracking-widest w-full">
        {footerName} &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}