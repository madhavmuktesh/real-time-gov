import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  // This state controls what the user sees: 'selection', 'citizen', or 'employee'
  const [view, setView] = useState('selection');

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 flex flex-col justify-center items-center p-4 font-sans">
      
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-5xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-teal-600 tracking-tight mb-4 drop-shadow-sm">
          GovConnect
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto font-medium">
          The next-generation public governance portal. Real-time transparency, secured for both citizens and officials.
        </p>
      </div>

      <div className="max-w-4xl w-full">
        
        {/* VIEW 1: The Initial Selection */}
        {view === 'selection' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Citizen Selection Button */}
            <button 
              onClick={() => setView('citizen')}
              className="bg-white/40 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 p-10 flex flex-col items-center text-center hover:bg-white/60 hover:-translate-y-2 transition-all duration-300 group cursor-pointer"
            >
              <div className="w-24 h-24 bg-indigo-100/80 rounded-full flex items-center justify-center mb-6 shadow-inner border border-white/50 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-12 h-12 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Citizen Portal</h2>
              <p className="text-slate-600 font-medium">Click here to access public services</p>
            </button>

            {/* Employee Selection Button */}
            <button 
              onClick={() => setView('employee')}
              className="bg-white/40 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 p-10 flex flex-col items-center text-center hover:bg-white/60 hover:-translate-y-2 transition-all duration-300 group cursor-pointer"
            >
              <div className="w-24 h-24 bg-teal-100/80 rounded-full flex items-center justify-center mb-6 shadow-inner border border-white/50 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Employee Portal</h2>
              <p className="text-slate-600 font-medium">Click here for official login</p>
            </button>

          </div>
        )}

        {/* VIEW 2: Citizen Options (Login & Register) */}
        {view === 'citizen' && (
          <div className="max-w-md mx-auto bg-white/40 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 p-8 flex flex-col items-center text-center">
            
            <button 
              onClick={() => setView('selection')} 
              className="self-start text-indigo-600 font-bold mb-6 hover:text-indigo-800 flex items-center transition-colors"
            >
              ← Back to Selection
            </button>
            
            <div className="w-20 h-20 bg-indigo-100/80 rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-white/50">
              <svg className="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
            </div>
            
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Public Citizen</h2>
            <p className="text-slate-600 mb-8">Search local government offices and view real-time official availability instantly.</p>
            
            <div className="w-full space-y-4">
              <Link to="/citizen/login" className="block w-full py-4 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all text-lg">
                Citizen Login
              </Link>
              <Link to="/citizen/register" className="block w-full py-4 px-4 bg-white/60 hover:bg-white/80 text-indigo-700 font-bold rounded-xl border border-white shadow-sm transition-all text-lg">
                Create New Account
              </Link>
            </div>
          </div>
        )}

        {/* VIEW 3: Employee Options (Login Only) */}
        {view === 'employee' && (
          <div className="max-w-md mx-auto bg-white/40 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 p-8 flex flex-col items-center text-center">
            
            <button 
              onClick={() => setView('selection')} 
              className="self-start text-teal-600 font-bold mb-6 hover:text-teal-800 flex items-center transition-colors"
            >
              ← Back to Selection
            </button>
            
            <div className="w-20 h-20 bg-teal-100/80 rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-white/50">
              <svg className="w-10 h-10 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
            </div>
            
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Government Employee</h2>
            <p className="text-slate-600 mb-8">Securely manage your daily attendance, GPS check-ins, and live duty status.</p>
            
            <div className="w-full">
              <Link to="/officer/login" className="block w-full py-4 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all text-lg">
                Secure Employee Login
              </Link>
            </div>
          </div>
        )}
        {/* Subtle Admin Footer Link */}
      <div className="absolute bottom-6 w-full text-center">
        <Link 
          to="/admin/login" 
          className="text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors"
        >
          Authorized Personnel Only | Admin Console
        </Link>
      </div>

      </div>
    </div>
  );
};

export default LandingPage;