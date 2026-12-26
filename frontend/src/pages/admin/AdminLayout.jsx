import React, { useState, useEffect, useContext } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const AdminLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const isSuperAdmin = user?.role === 'super_admin';

  const [offices, setOffices] = useState([]);
  const [status, setStatus] = useState({
    loading: false,
    error: null,
    success: null,
  });

  const fetchOffices = async () => {
    try {
      const response = await api.get('/admin/offices');

      if (Array.isArray(response.data)) {
        setOffices(response.data);
      } else if (response.data && Array.isArray(response.data.offices)) {
        setOffices(response.data.offices);
      } else if (response.data && Array.isArray(response.data.data)) {
        setOffices(response.data.data);
      } else {
        setOffices([]);
      }
    } catch (err) {
      console.error('Failed to load offices', err);
      setOffices([]);
    }
  };

  useEffect(() => {
    fetchOffices();
  }, []);

  const clearStatus = () => {
    setStatus({ loading: false, error: null, success: null });
  };

  const tabClass = ({ isActive }) =>
    `px-6 py-3 rounded-2xl font-bold transition-all shadow-sm whitespace-nowrap ${
      isActive
        ? 'bg-indigo-600 text-white shadow-indigo-500/30'
        : 'bg-white/50 text-slate-600 hover:bg-white/80'
    }`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 font-sans pb-12">
      <header className="sticky top-0 z-50 bg-white/60 backdrop-blur-md border-b border-white/50 shadow-sm py-4 px-4 mb-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div>
            <h1 className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-teal-600 tracking-tight">
              GovConnect Admin
            </h1>
            <p className="text-slate-500 text-sm mt-1 font-medium flex items-center gap-2">
              Control Panel | Logged in as:
              <span className="font-bold text-slate-700">{user?.name}</span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-bold ${
                  isSuperAdmin
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-teal-100 text-teal-700'
                }`}
              >
                {isSuperAdmin ? 'SUPER ADMIN' : 'OFFICE ADMIN'}
              </span>
            </p>
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="mt-4 md:mt-0 bg-white/80 hover:bg-red-50 text-slate-700 hover:text-red-600 px-5 py-2 rounded-full font-medium transition-all border border-slate-200 hover:border-red-200 shadow-sm"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4">
        <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
          <NavLink
            to="/admin/officers"
            className={tabClass}
            onClick={clearStatus}
          >
            Officer Management
          </NavLink>

          {isSuperAdmin && (
            <>
              <NavLink
                to="/admin/offices"
                className={tabClass}
                onClick={clearStatus}
              >
                Infrastructure
              </NavLink>

              <NavLink
                to="/admin/admins"
                className={tabClass}
                onClick={clearStatus}
              >
                System Admins
              </NavLink>
            </>
          )}
        </div>

        <div className="bg-white/40 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 p-8">
          {status.error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 text-red-700 rounded-xl text-sm font-medium backdrop-blur-sm">
              {status.error}
            </div>
          )}

          {status.success && (
            <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/50 text-emerald-700 rounded-xl text-sm font-medium backdrop-blur-sm">
              {status.success}
            </div>
          )}

          <Outlet
            context={{
              user,
              isSuperAdmin,
              offices,
              fetchOffices,
              status,
              setStatus,
            }}
          />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;