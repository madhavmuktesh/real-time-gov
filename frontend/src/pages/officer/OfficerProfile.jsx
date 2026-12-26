import React, { useEffect, useState } from 'react';
import api from '../../services/api';

const OfficerProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/officers/me');
        setProfile(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-slate-600 font-medium">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-teal-600 p-8 text-white">
          <h1 className="text-3xl font-extrabold">{profile.name}</h1>
          <p className="mt-2 text-indigo-100">{profile.designation}</p>
        </div>

        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Personal Details</h2>
            <div className="space-y-3 text-slate-700">
              <p><span className="font-semibold">Employee ID:</span> {profile.employeeId}</p>
              <p><span className="font-semibold">Name:</span> {profile.name}</p>
              <p><span className="font-semibold">Email:</span> {profile.email}</p>
              <p><span className="font-semibold">Designation:</span> {profile.designation}</p>
              <p><span className="font-semibold">Department:</span> {profile.department}</p>
              <p><span className="font-semibold">Current Status:</span> {profile.currentStatus}</p>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Office Details</h2>
            <div className="space-y-3 text-slate-700">
              <p><span className="font-semibold">Office Name:</span> {profile.office?.officeName || 'N/A'}</p>
              <p><span className="font-semibold">Department / Ministry:</span> {profile.office?.departmentMinistry || 'N/A'}</p>
              <p><span className="font-semibold">Mandal:</span> {profile.office?.location?.mandal || 'N/A'}</p>
              <p><span className="font-semibold">Village:</span> {profile.office?.location?.village || 'N/A'}</p>
              <p><span className="font-semibold">Address:</span> {profile.office?.officeAddress || 'N/A'}</p>
              <p><span className="font-semibold">Working Hours:</span> {profile.office?.workingHours || 'N/A'}</p>
              <p><span className="font-semibold">Lunch Break:</span> {profile.office?.lunchBreakTiming || 'N/A'}</p>
            </div>
          </div>

          <div className="md:col-span-2 bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Account Info</h2>
            <div className="space-y-3 text-slate-700">
              <p>
                <span className="font-semibold">Created At:</span>{' '}
                {profile.createdAt ? new Date(profile.createdAt).toLocaleString() : 'N/A'}
              </p>
              <p>
                <span className="font-semibold">Last Updated:</span>{' '}
                {profile.updatedAt ? new Date(profile.updatedAt).toLocaleString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficerProfile;