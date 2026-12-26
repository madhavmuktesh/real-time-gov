import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';

const CitizenRegister = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // NEW: State to track if registration was successful
  const [isSuccess, setIsSuccess] = useState(false);
  
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    if (formData.password !== formData.confirmPassword) return setError('Passwords do not match');

    setIsLoading(true);
    try {
      // Hit the register API
      await api.post('/auth/register', {
        name: formData.name, email: formData.email, password: formData.password
      });
      
      // Instead of logging in, trigger the success screen!
      setIsSuccess(true);
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- SUCCESS SCREEN UI ---
  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 px-4 py-8 font-sans">
        <div className="max-w-md w-full bg-white/60 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-10 text-center">
          <div className="w-24 h-24 bg-emerald-100/80 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-white/50">
            <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-800 mb-4">Account Created!</h2>
          <p className="text-slate-600 font-medium mb-8">
            Your citizen account has been successfully registered. You can now log in to access the public dashboard.
          </p>
          <button 
            onClick={() => navigate('/citizen/login')}
            className="w-full py-4 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all text-lg"
          >
            Go to Login Page
          </button>
        </div>
      </div>
    );
  }

  // --- REGISTRATION FORM UI ---
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 px-4 py-8 font-sans">
      <div className="max-w-md w-full bg-white/60 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-teal-600">
            Create Account
          </h2>
          <p className="text-slate-500 mt-2 font-medium">Join the Public Governance Portal</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 text-red-700 rounded-xl text-sm font-medium backdrop-blur-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">Full Name</label>
            <input
              type="text" name="name" required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400"
              placeholder="John Doe" value={formData.name} onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">Email Address</label>
            <input
              type="email" name="email" required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400"
              placeholder="citizen@example.com" value={formData.email} onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">Password</label>
            <input
              type="password" name="password" required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400"
              placeholder="••••••••" value={formData.password} onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">Confirm Password</label>
            <input
              type="password" name="confirmPassword" required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400"
              placeholder="••••••••" value={formData.confirmPassword} onChange={handleChange}
            />
          </div>

          <button
            type="submit" disabled={isLoading}
            className={`w-full py-3.5 px-4 text-white font-bold rounded-xl shadow-md transition-all mt-6 ${
              isLoading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg'
            }`}
          >
            {isLoading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600 font-medium">
          Already have an account?{' '}
          <Link to="/citizen/login" className="text-indigo-600 hover:text-indigo-800 hover:underline">
            Log in here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CitizenRegister;