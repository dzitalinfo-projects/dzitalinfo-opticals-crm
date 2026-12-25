import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config'; 

export default function LoginPage({ onLoginSuccess }) {
  const [formData, setFormData] = useState({ username: '', password: '', clientCode: '' });

  // Pre-load the last client code configuration mapped on this machine terminal
  useEffect(() => {
    const savedCode = localStorage.getItem("optical_client_code");
    if (savedCode) {
      setFormData(prev => ({ ...prev, clientCode: savedCode }));
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = formData.clientCode.trim();
	
	//alert(cleanCode);
    
    if (!cleanCode) {
      alert("Please enter your assigned Client Code");
      return;
    }
    
    try {
      // Maps targeting directly to the structural live backend script execution route
      const url = `${API_BASE_URL}api.php?action=login&client_code=${cleanCode}`;

      // Persist tenant assignment locally so all systemic operations inherit the pathing criteria
      localStorage.setItem("optical_client_code", cleanCode);

      const res = await axios.post(url, {
        username: formData.username,
        password: formData.password
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (res.data && res.data.status === 'success') {
        onLoginSuccess(res.data.user);
      } else {
        alert(res.data?.message || "Authentication failed or database target mismatch.");
      }
    } catch (err) {
      console.error("Login Interface Execution Exception:", err);
      alert(err.response?.data?.message || "Network path unresolved. Please confirm host server metrics.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-2 text-center text-slate-800">Dzitalinfo Optical CRM</h2>
        <p className="text-sm text-center text-gray-500 mb-6">Multi-Tenant Client Portal</p>
        
        <div className="space-y-4">
         

          <div>
            <label className="text-xs font-semibold text-slate-600 uppercase block mb-1">User Identifier</label>
            <input 
              type="text" 
              placeholder="Username" 
              value={formData.username}
              className="w-full border p-3 rounded-lg outline-blue-500 text-sm"
              onChange={(e) => setFormData({...formData, username: e.target.value})}
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 uppercase block mb-1">Security Key</label>
            <input 
              type="password" 
              placeholder="Password" 
              value={formData.password}
              className="w-full border p-3 rounded-lg outline-blue-500 text-sm"
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
          </div>
		  
		   <div>
            <label className="text-xs font-semibold text-slate-600 uppercase block mb-1">Client Code </label>
            <input 
              type="text" 
              placeholder="e.g. dzitalinfo_opticals_crm" 
              value={formData.clientCode}
              className="w-full border p-3 rounded-lg outline-blue-500 font-mono text-sm tracking-wide bg-slate-50"
              onChange={(e) => setFormData({...formData, clientCode: e.target.value})}
              required
            />
          </div>

          <button className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 mt-2 transition duration-150 shadow-md active:scale-[0.98]">
            Authenticate
          </button>
        </div>
      </form>
    </div>
  );
}