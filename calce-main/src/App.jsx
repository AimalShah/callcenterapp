import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppProvider, useApp } from './context/AppContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Agents from './pages/Agents';
import Tickets from './pages/Tickets';
import ComplaintRegistration from './pages/ComplaintRegistration';
import ComplaintStatus from './pages/ComplaintStatus';
import AgentWorkspace from './pages/AgentWorkspace';
import Settings from './pages/Settings';
import Layout from './components/Layout';

// Wrapper for Protected Routes (with Layout)
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useApp();

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kp-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Layout>{children}</Layout>;
};

// Protected route for Agent Workspace (without Layout)
const ProtectedAgentWorkspace = () => {
  const { user, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kp-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Only allow agents to access workspace
  if (user.role !== 'Agent') {
    return <Navigate to="/dashboard" replace />;
  }

  return <AgentWorkspace />;
};

// Public route wrapper that redirects if already logged in
const PublicRoute = ({ children }) => {
  const { user, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kp-green mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is already logged in, redirect based on role
  if (user) {
    if (user.role === 'Agent') {
      return <Navigate to="/workspace" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

function App() {
  return (
    <AppProvider>
      <Toaster position="top-right" theme="light" closeButton />
      <Routes>
        <Route path="/" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/workspace" element={<ProtectedAgentWorkspace />} />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/agents" element={
          <ProtectedRoute>
            <Agents />
          </ProtectedRoute>
        } />
        <Route path="/tickets" element={
          <ProtectedRoute>
            <Tickets />
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        } />
        {/* Admin no longer needs New Complaint here, but keeping route accessible if needed, or remove from SB */}
        <Route path="/complaints/new" element={
          <ProtectedRoute>
            <ComplaintRegistration />
          </ProtectedRoute>
        } />
        <Route path="/complaints/status" element={
          <ProtectedRoute>
            <ComplaintStatus />
          </ProtectedRoute>
        } />
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
