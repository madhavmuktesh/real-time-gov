import React, { useState } from 'react';
import { Navigate, useOutletContext } from 'react-router-dom';
import api from '../../services/api';

const SystemAdminsPage = () => {
  const { isSuperAdmin, status, setStatus } = useOutletContext();

  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'office_admin',
  });

  if (!isSuperAdmin) {
    return <Navigate to="/admin/officers" replace />;
  }

  const handleAdminChange = (e) => {
    setAdminForm({ ...adminForm, [e.target.name]: e.target.value });
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: null, success: null });

    try {
      await api.post('/admin/users', adminForm);
      setStatus({
        loading: false,
        error: null,
        success: `Success! ${adminForm.role} account created for ${adminForm.name}`,
      });
      setAdminForm({
        name: '',
        email: '',
        password: '',
        role: 'office_admin',
      });
    } catch (err) {
      setStatus({
        loading: false,
        success: null,
        error: err.response?.data?.message || 'Failed to create admin.',
      });
    }
  };

  return (
    <div>
      <div className="mb-8 border-b border-white/40 pb-4">
        <h2 className="text-3xl font-extrabold text-slate-800">Create Administrator</h2>
        <p className="text-slate-600 mt-2 font-medium">
          Generate credentials for a new system manager.
        </p>
      </div>

      <form onSubmit={handleCreateAdmin} className="space-y-6 max-w-xl">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
            Admin Name
          </label>
          <input
            type="text"
            name="name"
            required
            className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl outline-none shadow-inner"
            value={adminForm.name}
            onChange={handleAdminChange}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
            Admin Email
          </label>
          <input
            type="email"
            name="email"
            required
            className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl outline-none shadow-inner"
            value={adminForm.email}
            onChange={handleAdminChange}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
            Temporary Password
          </label>
          <input
            type="password"
            name="password"
            required
            className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl outline-none shadow-inner"
            value={adminForm.password}
            onChange={handleAdminChange}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
            Access Level
          </label>
          <select
            name="role"
            required
            className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl outline-none shadow-inner"
            value={adminForm.role}
            onChange={handleAdminChange}
          >
            <option value="office_admin">
              Office Admin (Can only manage officers)
            </option>
            <option value="super_admin">
              Super Admin (Master access)
            </option>
          </select>
        </div>

        <div className="mt-8">
          <button
            type="submit"
            disabled={status.loading}
            className="w-full py-4 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all disabled:bg-indigo-400 disabled:cursor-not-allowed"
          >
            {status.loading ? 'Creating Administrator...' : 'Create Administrator Account'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SystemAdminsPage;