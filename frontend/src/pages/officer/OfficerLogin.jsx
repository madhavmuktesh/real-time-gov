import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const OfficerLogin = () => {
  const [employeeId, setEmployeeId] = useState('');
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
      const response = await api.post('/officers/login', { employeeId, password });
      login(response.data.officer, response.data.token);
      navigate('/officer/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login. Check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-700 to-indigo-900 px-4 font-sans">
      <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8 text-white">
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-white/20 rounded-2xl mx-auto flex items-center justify-center mb-4 border border-white/30">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
          </div>
          <h2 className="text-3xl font-extrabold tracking-wide">Officer Portal</h2>
          <p className="text-slate-300 mt-2 font-medium">Secured State Access</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 text-red-200 rounded-xl text-sm font-medium backdrop-blur-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2 ml-1">Employee ID</label>
            <input
              type="text" required
              className="w-full px-4 py-3 bg-slate-900/50 border border-white/20 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner text-white placeholder-slate-500"
              placeholder="e.g., AP-REV-405"
              value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2 ml-1">Password</label>
            <input
              type="password" required
              className="w-full px-4 py-3 bg-slate-900/50 border border-white/20 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner text-white placeholder-slate-500"
              placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit" disabled={isLoading}
            className={`w-full py-3.5 px-4 text-white font-bold rounded-xl shadow-lg transition-all mt-6 border border-white/10 ${
              isLoading ? 'bg-indigo-500/50 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/20'
            }`}
          >
            {isLoading ? 'Verifying Identity...' : 'Secure Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OfficerLogin;