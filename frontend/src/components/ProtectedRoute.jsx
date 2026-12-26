import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading } = useContext(AuthContext);

  // 1. Wait for AuthContext to finish checking local storage
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading secure portal...</div>;
  }

  // 2. If no user is logged in, kick to home
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // 3. If the user doesn't have the right role, kick to home
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // 4. Everything is good, let them in!
  return children;
};

export default ProtectedRoute;