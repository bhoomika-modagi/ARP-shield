import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Permission, can } from '../utils/permissions';

interface Props {
  children: React.ReactNode;
  /** When set, the user must hold this permission or is sent back to the dashboard. */
  permission?: Permission;
}

export const ProtectedRoute: React.FC<Props> = ({ children, permission }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (permission && !can(user?.role, permission)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};
