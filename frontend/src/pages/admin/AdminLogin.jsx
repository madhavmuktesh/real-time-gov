import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await api.post('/admin/login', { email, password });

      const userData = response.data.admin || response.data.user;
      const token = response.data.token;

      const securedAdmin = {
        ...userData,
        role: userData.role || 'super_admin',
      };

      login(securedAdmin, token);

      navigate('/admin/officers', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid admin credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4 font-sans">
      <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8">
        <button
          onClick={() => navigate('/')}
          className="self-start text-indigo-300 font-bold mb-4 hover:text-indigo-100 flex items-center transition-colors"
        >
          ← Return to Public Portal
        </button>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-red-500/20 rounded-2xl mx-auto flex items-center justify-center mb-4 border border-red-500/30">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              ></path>
            </svg>
          </div>
          <h2 className="text-3xl font-extrabold text-white tracking-wide">
            System Admin
          </h2>
          <p className="text-slate-400 mt-2 font-medium">Restricted Access Level</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 text-red-200 rounded-xl text-sm font-medium backdrop-blur-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2 ml-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              className="w-full px-4 py-3 bg-slate-900/50 border border-white/20 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner text-white placeholder-slate-500"
              placeholder="admin@gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2 ml-1">
              Master Password
            </label>
            <input
              type="password"
              required
              className="w-full px-4 py-3 bg-slate-900/50 border border-white/20 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner text-white placeholder-slate-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-4 px-4 text-white font-bold rounded-xl shadow-lg transition-all mt-6 border border-white/10 ${
              isLoading
                ? 'bg-indigo-500/50 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/20'
            }`}
          >
            {isLoading ? 'Authenticating...' : 'Authorize Access'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;