import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const OfficerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/officers/me');
        setProfile(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-slate-600 font-medium">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-teal-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="bg-white/80 backdrop-blur-md border border-slate-200 rounded-3xl shadow-sm p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800">
              Welcome, {profile?.name || user?.name}
            </h1>
            <p className="text-slate-500 mt-1">
              Officer dashboard with profile and shift details
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/officer/attendance')}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-semibold shadow-sm"
            >
              Open Attendance
            </button>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-5 py-3 bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 rounded-2xl font-semibold border border-slate-200"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-slate-800">Profile</h2>
              <p className="text-slate-500 mt-1">Your official employee details</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Employee ID</p>
                <p className="text-lg font-bold text-slate-800">{profile.employeeId}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Full Name</p>
                <p className="text-lg font-bold text-slate-800">{profile.name}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Email</p>
                <p className="text-lg font-bold text-slate-800 break-all">{profile.email}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Designation</p>
                <p className="text-lg font-bold text-slate-800">{profile.designation}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Department</p>
                <p className="text-lg font-bold text-slate-800">{profile.department}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Current Status</p>
                <p className="text-lg font-bold text-slate-800">{profile.currentStatus}</p>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-slate-800">Shift Details</h2>
              <p className="text-slate-500 mt-1">Assigned office and schedule information</p>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Office Name</p>
                <p className="text-lg font-bold text-slate-800">
                  {profile.office?.officeName || 'N/A'}
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Department / Ministry</p>
                <p className="text-lg font-bold text-slate-800">
                  {profile.office?.departmentMinistry || 'N/A'}
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Location</p>
                <p className="text-lg font-bold text-slate-800">
                  {profile.office?.location?.mandal || 'N/A'}
                  {profile.office?.location?.village ? `, ${profile.office.location.village}` : ''}
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-sm text-slate-500">Office Address</p>
                <p className="text-lg font-bold text-slate-800">
                  {profile.office?.officeAddress || 'N/A'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <p className="text-sm text-slate-500">Working Hours</p>
                  <p className="text-lg font-bold text-slate-800">
                    {profile.office?.workingHours || 'N/A'}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <p className="text-sm text-slate-500">Lunch Break</p>
                  <p className="text-lg font-bold text-slate-800">
                    {profile.office?.lunchBreakTiming || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default OfficerDashboard;