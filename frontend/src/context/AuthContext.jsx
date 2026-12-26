import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // Crucial for preventing flashes

  useEffect(() => {
    // 1. Check local storage when the app first loads
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedUser && storedToken) {
      try {
        // Parse the stored user and set them in state
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch (error) {
        console.error("Failed to parse stored user data");
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
    
    // Tell the app we are done checking so the ProtectedRoute can evaluate
    setIsLoading(false);
  }, []);

  const login = (userData, authToken) => {
    // Save to state
    setUser(userData);
    setToken(authToken);
    
    // Save to local storage so you stay logged in on refresh
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {/* Do not render the app until we finish checking local storage */}
      {!isLoading && children}
    </AuthContext.Provider>
  );
};