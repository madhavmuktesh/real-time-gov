import React, { useState, useEffect, useContext } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';

// Connect to the backend socket server
const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000');

const CitizenDashboard = () => {
  // Authentication & Navigation
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // Search & Navigation State
  const [districtQuery, setDistrictQuery] = useState('');
  const [offices, setOffices] = useState([]);
  const [selectedOffice, setSelectedOffice] = useState(null);
  
  // Data State
  const [officeDetails, setOfficeDetails] = useState(null);
  const [departments, setDepartments] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // --- 1. Search for Offices ---
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!districtQuery) return;
    
    setIsLoading(true);
    try {
      const response = await api.get(`/public/offices?district=${districtQuery}`);
      setOffices(response.data);
      setSelectedOffice(null); // Reset selection on new search
    } catch (error) {
      console.error("Error fetching offices:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2. Load Specific Office & Roster ---
  const handleSelectOffice = async (officeId) => {
    setIsLoading(true);
    try {
      const response = await api.get(`/public/offices/${officeId}`);
      setSelectedOffice(officeId);
      setOfficeDetails(response.data.officeData);
      setDepartments(response.data.departments);
    } catch (error) {
      console.error("Error fetching office details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 3. Real-Time Socket Listener ---
  useEffect(() => {
    // Listen for the broadcast we wrote in officerController.js
    socket.on('statusUpdate', (data) => {
      const { officerId, status, officeId } = data;

      // Only update the screen if the event belongs to the office we are currently viewing
      if (selectedOffice === officeId) {
        setDepartments((prevDepartments) => {
          // Create a deep copy of the departments object
          const updatedDepts = { ...prevDepartments };
          
          // Loop through the departments to find and update the specific officer
          Object.keys(updatedDepts).forEach((deptName) => {
            updatedDepts[deptName] = updatedDepts[deptName].map(officer => {
              if (officer._id === officerId) {
                return { ...officer, currentStatus: status };
              }
              return officer;
            });
          });
          
          return updatedDepts;
        });
      }
    });

    // Cleanup listener when component unmounts
    return () => {
      socket.off('statusUpdate');
    };
  }, [selectedOffice]);

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      {/* Header with User Info and Logout */}
      <header className="bg-blue-900 text-white py-6 px-4 shadow-md">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-wide">Public Live Roster</h1>
            <p className="text-blue-200 mt-1">Welcome back, {user?.name || 'Citizen'}</p>
          </div>
          
          <button 
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="mt-4 md:mt-0 bg-slate-800 hover:bg-red-600 text-white px-5 py-2 rounded-lg font-medium transition-colors border border-slate-700 hover:border-red-600 shadow-sm"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Sidebar: Search & Office List */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-lg mb-4">Find Local Office</h3>
            <form onSubmit={handleSearch} className="space-y-3">
              <input 
                type="text" 
                placeholder="Enter District (e.g., Guntur)"
                className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                value={districtQuery}
                onChange={(e) => setDistrictQuery(e.target.value)}
              />
              <button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors"
              >
                Search Offices
              </button>
            </form>
          </div>

          {/* Office Results List */}
          {offices.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 p-4 border-b border-slate-200">
                <h4 className="font-semibold text-slate-700">Results</h4>
              </div>
              <ul className="divide-y divide-slate-100">
                {offices.map(office => (
                  <li key={office._id}>
                    <button 
                      onClick={() => handleSelectOffice(office._id)}
                      className={`w-full text-left p-4 hover:bg-blue-50 transition-colors ${
                        selectedOffice === office._id ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                      }`}
                    >
                      <p className="font-medium text-slate-800">{office.officeName}</p>
                      <p className="text-sm text-slate-500">{office.location.mandal}, {office.location.village}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Main Area: Office Details & Live Roster */}
        <div className="lg:col-span-3">
          {!selectedOffice ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500 flex flex-col items-center justify-center h-full min-h-[400px]">
              <svg className="w-16 h-16 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
              <h2 className="text-xl font-medium">No Office Selected</h2>
              <p className="mt-2">Search for your district and select an office to view real-time officer availability.</p>
            </div>
          ) : isLoading && !officeDetails ? (
            <div className="text-center p-12">Loading live data...</div>
          ) : (
            <div className="space-y-6">
              
              {/* Office Header Card */}
              {officeDetails && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-center">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">{officeDetails.officeName}</h2>
                    <p className="text-slate-500 mt-1">{officeDetails.departmentMinistry}</p>
                    <p className="text-sm text-slate-400 mt-2">{officeDetails.contact?.officeAddress}</p>
                  </div>
                  <div className="mt-4 md:mt-0 text-right">
                    <p className="text-sm font-medium text-slate-700">Timings: {officeDetails.timings?.workingHours}</p>
                    <p className="text-sm text-slate-500">Break: {officeDetails.timings?.lunchBreakTiming}</p>
                  </div>
                </div>
              )}

              {/* Roster grouped by Department */}
              {Object.keys(departments).map(deptName => (
                <div key={deptName} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 p-4 border-b border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800">{deptName} Department</h3>
                  </div>
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {departments[deptName].map(officer => (
                      <div key={officer._id} className="border border-slate-100 rounded-lg p-4 hover:shadow-md transition-shadow bg-white flex items-center space-x-4">
                        
                        {/* Profile Picture Placeholder */}
                        <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-xl font-bold text-slate-400 shrink-0">
                          {officer.name.charAt(0)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{officer.name}</p>
                          <p className="text-xs text-slate-500 truncate">{officer.designation}</p>
                        </div>

                        {/* Live Status Tag */}
                        <div className="shrink-0">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
                            ${officer.currentStatus === 'Working' ? 'bg-green-100 text-green-800 border-green-200' : 
                              officer.currentStatus === 'Field Duty' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 
                              'bg-slate-100 text-slate-600 border-slate-200'}`}>
                            
                            {/* Blinking dot for live status */}
                            {(officer.currentStatus === 'Working' || officer.currentStatus === 'Field Duty') && (
                              <span className={`w-2 h-2 mr-1.5 rounded-full animate-pulse
                                ${officer.currentStatus === 'Working' ? 'bg-green-500' : 'bg-yellow-500'}`}>
                              </span>
                            )}
                            
                            {officer.currentStatus}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              
              {Object.keys(departments).length === 0 && (
                <div className="text-center p-8 bg-white rounded-xl border border-slate-200 text-slate-500">
                  No officers assigned to this office yet.
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CitizenDashboard;