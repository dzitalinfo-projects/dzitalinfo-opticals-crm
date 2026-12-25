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
export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("optical_user");
    return saved ? JSON.parse(saved) : null;
  });

  const handleLoginSuccess = (userData) => {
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
        {/* --- Public Routes --- */}
        <Route 
          path="/login" 
          element={!user ? <LoginPage onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/" />} 
        />

        {/* --- Protected App Routes (With Header/Menu) --- */}
        <Route 
          path="/" 
          element={user ? <Layout user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
        >
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          
          {/* Master Data Modules */}
          <Route path="products" element={<ProductMaster />} />
          <Route path="accounts" element={<AccountMaster />} />
          <Route path="company-settings" element={<CompanySettings />} />

          {/* Purchase Module */}
          <Route path="purchase-entry" element={<PurchasePage />} />
          <Route path="purchase-entry/:id" element={<PurchasePage />} />
          <Route path="purchase-report" element={<PurchaseReport />} />
          <Route path="/detailed-purchase-report" element={<DetailedPurchaseReport />} />
		  <Route path="barcode-report" element={<BarcodeReport />} />
      <Route path="/customer-info-report" element={<CustomerInfoReport />} />
          
          {/* Sales Module */}
          <Route path="order-panel" element={<OrderPanel />} />
          <Route path="order-panel/:id" element={<OrderPanel />} />
          <Route path="sales-report" element={<SalesReport />} />
          <Route path="/today-activity-report" element={<TodayActivityReport />} />
          <Route path="/detailed-sales-report" element={<DetailedSalesReport />} />
          <Route path="/dob-report" element={<DobReport />} />
          <Route path="pending-report" element={<PendingReport />} />
          
          {/* Inventory Module */}
          <Route path="stock-report" element={<StockReport />} />
        </Route>

        {/* --- Full-Screen Print Routes (No Header/Menu) --- */}
        <Route path="/print-invoice/:id" element={<PrintInvoice />} />
        <Route path="/print-purchase/:id" element={<PrintPurchase />} />
		<Route path="/print-barcode/:id" element={<PrintBarcode />} />

        {/* --- Catch-all Redirection --- */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}