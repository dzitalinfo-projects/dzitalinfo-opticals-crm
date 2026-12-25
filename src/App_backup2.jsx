import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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
// import DetailedStockReport from './pages/DetailedStockReport';
// ── Permission Gate Component ────────────────────────────────────────
// Renders children only if user has the required permission.
// Otherwise redirects to dashboard with a "no access" state.
function PermRoute({ perm, permissions, children }) {
  // Admin role always bypasses all checks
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

  // Safely read permissions array from stored user
  const permissions = user?.permissions
    ? (Array.isArray(user.permissions) ? user.permissions : JSON.parse(user.permissions || '[]'))
    : [];

  // Admin role_name bypasses everything
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const perms = isAdmin ? ['admin_all'] : permissions;

  const handleLoginSuccess = (userData) => {
    // Ensure permissions is stored as array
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
        {/* ── Public ── */}
        <Route
          path="/login"
          element={!user ? <LoginPage onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/" />}
        />

        {/* ── Protected (with layout) ── */}
        <Route
          path="/"
          element={user ? <Layout user={user} permissions={perms} onLogout={handleLogout} /> : <Navigate to="/login" />}
        >
          <Route index element={<Navigate to="/dashboard" />} />

          {/* Dashboard */}
          <Route
            path="dashboard"
            element={
              <PermRoute perm="view_dashboard" permissions={perms}>
                <Dashboard />
              </PermRoute>
            }
          />

          {/* ── Master Data ── */}
          <Route
            path="products"
            element={
              <PermRoute perm="view_products" permissions={perms}>
                <ProductMaster />
              </PermRoute>
            }
          />
          <Route
            path="accounts"
            element={
              <PermRoute perm="view_accounts" permissions={perms}>
                <AccountMaster />
              </PermRoute>
            }
          />
          <Route
            path="company-settings"
            element={
              <PermRoute perm="view_company" permissions={perms}>
                <CompanySettings />
              </PermRoute>
            }
          />
          <Route
            path="roles"
            element={
              <PermRoute perm="manage_roles" permissions={perms}>
                <RolesManager />
              </PermRoute>
            }
          />
          <Route
            path="users"
            element={
              <PermRoute perm="manage_users" permissions={perms}>
                <UserMaster />
              </PermRoute>
            }
          />

          {/* ── Purchase ── */}
          <Route
            path="purchase-entry"
            element={
              <PermRoute perm="add_purchase" permissions={perms}>
                <PurchasePage />
              </PermRoute>
            }
          />
          <Route
            path="purchase-entry/:id"
            element={
              <PermRoute perm="edit_purchase" permissions={perms}>
                <PurchasePage />
              </PermRoute>
            }
          />
          <Route
            path="purchase-report"
            element={
              <PermRoute perm="view_purchase_report" permissions={perms}>
                <PurchaseReport />
              </PermRoute>
            }
          />
          <Route
            path="/detailed-purchase-report"
            element={
              <PermRoute perm="view_purchase_report" permissions={perms}>
                <DetailedPurchaseReport />
              </PermRoute>
            }
          />
          <Route
            path="barcode-report"
            element={
              <PermRoute perm="view_barcode_report" permissions={perms}>
                <BarcodeReport />
              </PermRoute>
            }
          />
          <Route
            path="/customer-info-report"
            element={
              <PermRoute perm="view_customer_report" permissions={perms}>
                <CustomerInfoReport />
              </PermRoute>
            }
          />

          {/* ── Sales ── */}
          <Route
            path="order-panel"
            element={
              <PermRoute perm="add_sales" permissions={perms}>
                <OrderPanel />
              </PermRoute>
            }
          />
          <Route
            path="order-panel/:id"
            element={
              <PermRoute perm="edit_sales" permissions={perms}>
                <OrderPanel />
              </PermRoute>
            }
          />
          <Route
            path="sales-report"
            element={
              <PermRoute perm="view_sales_report" permissions={perms}>
                <SalesReport />
              </PermRoute>
            }
          />
          <Route
            path="/today-activity-report"
            element={
              <PermRoute perm="view_today_report" permissions={perms}>
                <TodayActivityReport />
              </PermRoute>
            }
          />
          <Route
            path="/detailed-sales-report"
            element={
              <PermRoute perm="view_sales_report" permissions={perms}>
                <DetailedSalesReport />
              </PermRoute>
            }
          />
          <Route
            path="/dob-report"
            element={
              <PermRoute perm="view_dob_report" permissions={perms}>
                <DobReport />
              </PermRoute>
            }
          />
          <Route
            path="pending-report"
            element={
              <PermRoute perm="view_pending_report" permissions={perms}>
                <PendingReport />
              </PermRoute>
            }
          />

          {/* ── Inventory ── */}
          <Route
            path="stock-report"
            element={
              <PermRoute perm="view_stock_report" permissions={perms}>
                <StockReport />
              </PermRoute>
            }
          />
             {/* <Route
            path="/detailed-stock-report"
            element={
              <PermRoute perm="view_detailed_stock_report" permissions={perms}>
                <DetailedStockReport />
              </PermRoute>
            }
          />   */}
        </Route>
        {/* ── Full-Screen Print (no layout) ── */}
        <Route path="/print-invoice/:id" element={<PrintInvoice />} />
        <Route path="/print-purchase/:id" element={<PrintPurchase />} />
        <Route path="/print-barcode/:id" element={<PrintBarcode />} />

        {/* ── Catch-all ── */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
} 