import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import Header from './Header';

export default function Layout({ user, onLogout }) {
  const location = useLocation();

  // Navigation Menu Configuration
  const menuItems = [
    { name: 'Purchase Entry', path: '/purchase-entry', icon: '📥', color: 'blue' },
    { name: 'Purchase Report', path: '/purchase-report', icon: '📊', color: 'blue' },
    { name: 'New Order (Sale)', path: '/order-panel', icon: '🛒', color: 'green' },
    { name: 'Sales Report', path: '/sales-report', icon: '📜', color: 'green' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Fixed Header at the top */}
      <Header user={user} onLogout={onLogout} />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r hidden md:flex flex-col p-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 px-2">
            Main Menu
          </h3>
          
          <nav className="space-y-1 flex-1">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              const activeClass = item.color === 'blue' ? 'bg-blue-600' : 'bg-green-600';
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? `${activeClass} text-white font-bold shadow-md`
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Optional: Footer info in sidebar */}
          <div className="mt-auto p-2 border-t pt-4 text-center">
            <p className="text-xs text-slate-400 font-medium">Optical CRM v1.0</p>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {/* THIS IS WHERE THE PAGES RENDER */}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}