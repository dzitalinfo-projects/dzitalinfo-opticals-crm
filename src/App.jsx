import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';

// Import All Application Views
import LoginPage from './pages/LoginPage';
import PurchasePage from './pages/PurchasePage';
import PurchaseReport from './pages/PurchaseReport';
import OrderPanel from './pages/OrderPanel';
import SalesReport from './pages/SalesReport';
import PrintInvoice from './pages/PrintInvoice';
import PrintPurchase from './pages/PrintPurchase';
import StockReport from './pages/StockReport';
import ProductMaster from './pages/ProductMaster';
import AccountMaster from './pages/AccountMaster';
import BarcodeReport from './pages/BarcodeReport';
import PrintBarcode from './pages/PrintBarcode';
import Layout from './components/Layout';
import CompanySettings from './pages/CompanySettings';
import DetailedSalesReport from './pages/DetailedSalesReport';
import DobReport from './pages/DobReport';
import Dashboard from './pages/Dashboard';
import PendingReport from './pages/PendingReport';
import DetailedPurchaseReport from './pages/DetailedPurchaseReport';
import CustomerInfoReport from './pages/CustomerInfoReport';
import TodayActivityReport from './pages/TodayActivityReport';
import UserMaster from './pages/UserMaster';
import RolesManager from './pages/RolesManager';

// ── Global Interceptor Middleware (Fixed for Absolute Live Environments) ──
// ── Global Interceptor Middleware (Fixed to prioritize custom URL queries over localStorage) ──
axios.interceptors.request.use(
  (config) => {
    if (config.url) {
      // Intercept only dynamic database workflows targeting your api file engine
      if (config.url.includes('api.php') || config.url.includes('/api')) {
        
        const isAbsolute = config.url.startsWith('http://') || config.url.startsWith('https://');
        const urlObj = isAbsolute 
          ? new URL(config.url) 
          : new URL(config.url, window.location.origin);
        
        // 1. Check if the incoming request ALREADY has an explicit client_code attached
        const existingClientCode = urlObj.searchParams.get('client_code');
        
        if (!existingClientCode) {
          // 2. If NO client code is in the URL, pull the default tenant fallback from localStorage
          const storageClientCode = localStorage.getItem("optical_client_code");
          if (storageClientCode) {
            urlObj.searchParams.set('client_code', storageClientCode);
          }
        } else {
          // 3. If there IS an explicit client_code in the URL, keep it! Do not overwrite it.
          // Optional: decode it if it was wrapped in encodeURIComponent
          urlObj.searchParams.set('client_code', decodeURIComponent(existingClientCode));
        }
        
        // Re-assign the complete href string to preserve host domain configurations
        config.url = urlObj.href;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Permission Gate Component ──
function PermRoute({ perm, permissions, children }) {
  if (!perm || permissions.includes(perm) || permissions.includes('admin_all')) {
    return children;
  }
  return <Navigate to="/dashboard" replace state={{ denied: true }} />;
}

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("optical_user");
    return saved ? JSON.parse(saved) : null;
  });

  const permissions = user?.permissions
    ? (Array.isArray(user.permissions) ? user.permissions : JSON.parse(user.permissions || '[]'))
    : [];

  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const perms = isAdmin ? ['admin_all'] : permissions;

  const handleLoginSuccess = (userData) => {
    if (userData.permissions && typeof userData.permissions === 'string') {
      try { userData.permissions = JSON.parse(userData.permissions); } catch { userData.permissions = []; }
    }
    localStorage.setItem("optical_user", JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      localStorage.removeItem("optical_user");
      setUser(null);
    }
  };

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <Routes>
        {/* Public Route */}
        <Route 
          path="/login" 
          element={!user ? <LoginPage onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/" />} 
        />

        {/* Protected Dashboard Routes Structure */}
        <Route 
          path="/" 
          element={user ? <Layout user={user} permissions={perms} onLogout={handleLogout} /> : <Navigate to="/login" />}
        >
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<PermRoute perm="view_dashboard" permissions={perms}><Dashboard /></PermRoute>} />
          <Route path="products" element={<PermRoute perm="view_products" permissions={perms}><ProductMaster /></PermRoute>} />
          <Route path="accounts" element={<PermRoute perm="view_accounts" permissions={perms}><AccountMaster /></PermRoute>} />
          <Route path="company-settings" element={<PermRoute perm="view_company" permissions={perms}><CompanySettings /></PermRoute>} />
          <Route path="roles" element={<PermRoute perm="manage_roles" permissions={perms}><RolesManager /></PermRoute>} />
          <Route path="users" element={<PermRoute perm="manage_users" permissions={perms}><UserMaster /></PermRoute>} />
          <Route path="purchase-entry" element={<PermRoute perm="add_purchase" permissions={perms}><PurchasePage /></PermRoute>} />
          <Route path="purchase-entry/:id" element={<PermRoute perm="edit_purchase" permissions={perms}><PurchasePage /></PermRoute>} />
          <Route path="purchase-report" element={<PermRoute perm="view_purchase_report" permissions={perms}><PurchaseReport /></PermRoute>} />
          <Route path="detailed-purchase-report" element={<PermRoute perm="view_purchase_report" permissions={perms}><DetailedPurchaseReport /></PermRoute>} />
          <Route path="barcode-report" element={<PermRoute perm="view_barcode_report" permissions={perms}><BarcodeReport /></PermRoute>} />
          <Route path="customer-info-report" element={<PermRoute perm="view_customer_report" permissions={perms}><CustomerInfoReport /></PermRoute>} />
          <Route path="order-panel" element={<PermRoute perm="add_sales" permissions={perms}><OrderPanel /></PermRoute>} />
          <Route path="order-panel/:id" element={<PermRoute perm="edit_sales" permissions={perms}><OrderPanel /></PermRoute>} />
          <Route path="sales-report" element={<PermRoute perm="view_sales_report" permissions={perms}><SalesReport /></PermRoute>} />
          <Route path="today-activity-report" element={<PermRoute perm="view_today_report" permissions={perms}><TodayActivityReport /></PermRoute>} />
          <Route path="detailed-sales-report" element={<PermRoute perm="view_sales_report" permissions={perms}><DetailedSalesReport /></PermRoute>} />
          <Route path="dob-report" element={<PermRoute perm="view_dob_report" permissions={perms}><DobReport /></PermRoute>} />
          <Route path="pending-report" element={<PermRoute perm="view_pending_report" permissions={perms}><PendingReport /></PermRoute>} />
          <Route path="stock-report" element={<PermRoute perm="view_stock_report" permissions={perms}><StockReport /></PermRoute>} />
        </Route>

        {/* Print Layout Configurations */}
        <Route path="/print-invoice/:id" element={<PrintInvoice />} />
        <Route path="/print-purchase/:id" element={<PrintPurchase />} />
        <Route path="/print-barcode/:id" element={<PrintBarcode />} />

        {/* Catch All Redirect */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}