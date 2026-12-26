import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api from '../../services/api';

const OfficerManagementPage = () => {
  const { offices, status, setStatus } = useOutletContext();

  const [officerForm, setOfficerForm] = useState({
    employeeId: '',
    name: '',
    email: '',
    designation: '',
    department: '',
    office: '',
  });

  const handleOfficerChange = (e) => {
    const { name, value } = e.target;
    setOfficerForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleInviteOfficer = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: null, success: null });

    try {
      const payload = {
        employeeId: officerForm.employeeId,
        name: officerForm.name,
        email: officerForm.email,
        designation: officerForm.designation,
        department: officerForm.department,
        office: officerForm.office,
      };

      await api.post('/admin/officers/invite', payload);

      setStatus({
        loading: false,
        error: null,
        success: `Success! Invitation email sent to ${officerForm.email}`,
      });

      setOfficerForm({
        employeeId: '',
        name: '',
        email: '',
        designation: '',
        department: '',
        office: '',
      });
    } catch (err) {
      setStatus({
        loading: false,
        success: null,
        error: err.response?.data?.message || 'Failed to send invite.',
      });
    }
  };

  return (
    <div>
      <div className="mb-8 border-b border-white/40 pb-4">
        <h2 className="text-3xl font-extrabold text-slate-800">Provision New Officer</h2>
        <p className="text-slate-600 mt-2 font-medium">
          Securely email an account setup link to a new employee.
        </p>
      </div>

      <form onSubmit={handleInviteOfficer} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Employee ID
            </label>
            <input
              type="text"
              name="employeeId"
              required
              value={officerForm.employeeId}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="Enter employee ID"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              required
              value={officerForm.name}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="Enter officer name"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Work Email
            </label>
            <input
              type="email"
              name="email"
              required
              value={officerForm.email}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="Enter official email"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Designation
            </label>
            <input
              type="text"
              name="designation"
              required
              value={officerForm.designation}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="Enter designation"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Department
            </label>
            <input
              type="text"
              name="department"
              required
              value={officerForm.department}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="Enter department"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Assigned Office
            </label>
            <select
              name="office"
              required
              value={officerForm.office}
              onChange={handleOfficerChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
            >
              <option value="" disabled>
                Select an Office...
              </option>

              {Array.isArray(offices) &&
                offices.map((office) => (
                  <option key={office._id} value={office._id}>
                    {office.officeName} ({office.location?.mandal}, {office.location?.district})
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="md:col-span-2 mt-4">
          <button
            type="submit"
            disabled={status.loading}
            className="w-full py-4 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all disabled:bg-indigo-400 disabled:cursor-not-allowed"
          >
            {status.loading ? 'Sending Invitation...' : 'Send Setup Invitation'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OfficerManagementPage;