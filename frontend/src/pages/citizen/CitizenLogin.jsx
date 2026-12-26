import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const CitizenLogin = () => {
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
      const response = await api.post('/auth/login', { email, password });
      
      // Failsafe: Grab the user data whether the backend named it 'citizen' or 'user'
      const userData = response.data.citizen || response.data.user;
      const token = response.data.token;

      if (!userData || !token) {
        throw new Error("Invalid response received from server.");
      }

      // Failsafe: Ensure the role is explicitly set to 'citizen' so the ProtectedRoute doesn't block the redirect
      const securedUser = { ...userData, role: userData.role || 'citizen' };

      // Update the global Auth Context
      login(securedUser, token);

      // Add a tiny delay (100ms) to ensure React finishes updating the context before switching pages
      setTimeout(() => {
        navigate('/dashboard');
      }, 100);

    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 px-4 font-sans">
      <div className="max-w-md w-full bg-white/60 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate('/')} 
          className="self-start text-indigo-600 font-bold mb-4 hover:text-indigo-800 flex items-center transition-colors"
        >
          ← Home
        </button>

        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-teal-600">
            Citizen Login
          </h2>
          <p className="text-slate-500 mt-2 font-medium">Access your public dashboard</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 text-red-700 rounded-xl text-sm font-medium backdrop-blur-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">Email Address</label>
            <input
              type="email"
              required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400 text-slate-800"
              placeholder="citizen@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">Password</label>
            <input
              type="password"
              required
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none transition-all shadow-inner placeholder-slate-400 text-slate-800"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3.5 px-4 text-white font-bold rounded-xl shadow-md transition-all mt-4 ${
              isLoading 
                ? 'bg-indigo-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg'
            }`}
          >
            {isLoading ? 'Authenticating...' : 'Log In'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-600 font-medium">
          Don't have an account?{' '}
          <Link to="/citizen/register" className="text-indigo-600 hover:text-indigo-800 hover:underline">
            Sign up here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CitizenLogin;