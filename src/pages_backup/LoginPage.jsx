import React, { useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config'; // Import the dynamic URL

export default function LoginPage({ onLoginSuccess }) {
  const [formData, setFormData] = useState({ username: '', password: '' });

const handleSubmit = async (e) => {
  e.preventDefault();
  
  try {
    // 1. Changed https to http for local development
    const url = `${API_BASE_URL}api?action=login`;

    // 2. Axios sends 'formData' as JSON raw data automatically
    const res = await axios.post(url, formData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // 3. Robust response check
    if (res.data && res.data.status === 'success') {
      localStorage.setItem("optical_user", JSON.stringify(res.data.user));
      onLoginSuccess(res.data.user);
    } else {
      // Decode the error message from the JSON response
      alert(res.data?.message || "Invalid credentials or server error");
    }
  } catch (err) {
    console.error("Login Error:", err);
    // This catches network errors or empty responses
    alert("Connection failed. Ensure XAMPP is running and use http:// instead of https://");
  }
};

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center text-slate-800">Dzitalinfo Optical CRM</h2>
        <div className="space-y-4">
          <input 
            type="text" placeholder="Username" className="w-full border p-3 rounded-lg outline-blue-500"
            onChange={(e) => setFormData({...formData, username: e.target.value})}
          />
          <input 
            type="password" placeholder="Password" className="w-full border p-3 rounded-lg outline-blue-500"
            onChange={(e) => setFormData({...formData, password: e.target.value})}
          />
          <button className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700">
            Login
          </button>
        </div>
      </form>
    </div>
  );
}